package postgres

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/repository"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type BookingRepo struct {
	db *gorm.DB
}

var _ repository.BookingRepository = (*BookingRepo)(nil)

func NewBookingRepo(db *gorm.DB) *BookingRepo {
	return &BookingRepo{db: db}
}

func (r *BookingRepo) CreateIfAvailable(ctx context.Context, booking *domain.Booking) error {
	return r.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
		// ช่วง 1: lock แถวห้องไว้ตลอด transaction เพื่อให้ request ที่จองห้องเดียวกันต้องต่อคิว
		var room RoomModel
		err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&room, booking.RoomID).Error
		if errors.Is(err, gorm.ErrRecordNotFound) {
			return domain.ErrRoomNotFound
		}
		if err != nil {
			return fmt.Errorf("lock room %d: %w", booking.RoomID, err)
		}
		// ช่วง 2: ตรวจ status และ capacity ซ้ำ
		if room.Status != string(domain.RoomStatusActive) {
			return domain.ErrRoomInactive
		}
		if room.Capacity < booking.Attendees {
			return domain.ErrCapacityExceeded
		}
		// ช่วง 3: นับการจองที่ซ้อน (ใช้ err = ไม่ใช่ :=)
		var n int64
		err = tx.Model(&BookingModel{}).
			Where("room_id = ? AND status = ? AND start_time < ? AND end_time > ?",
				booking.RoomID, string(domain.BookingStatusActive), booking.EndTime, booking.StartTime).
			Count(&n).Error
		if err != nil {
			return fmt.Errorf("count overlapping bookings: %w", err)
		}
		if n > 0 {
			return domain.ErrRoomNotAvailable
		}
		// ช่วง 4: บันทึกการจอง
		m := bookingFromDomain(booking) // แปลง domain -> model
		// ดัก error ตอนสร้างการจอง
		if err := tx.Omit(clause.Associations).Create(&m).Error; err != nil {
			return fmt.Errorf("create booking for room %d: %w", booking.RoomID, err)
		}
		*booking = bookingToDomain(m) // แปลง model → domain (ส่ง ID กลับ)
		return nil
	})
}

func (r *BookingRepo) FindByID(ctx context.Context, id uint) (*domain.Booking, error) {
	var m BookingModel
	err := r.db.WithContext(ctx).First(&m, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrBookingNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("find booking %d: %w", id, err)
	}
	booking := bookingToDomain(m)
	return &booking, nil
}

func (r *BookingRepo) ListByUser(ctx context.Context, userID uint, filter domain.BookingFilter) ([]domain.Booking, int64, error) {
	// ส่วน 1: query ฐาน (เงื่อนไขที่มีทุกครั้ง)
	q := r.db.WithContext(ctx).Model(&BookingModel{}).
		Where("user_id = ?", userID)
	// ส่วน 2: กรองช่วงเวลา (ถ้าส่งมา)
	if filter.From != nil {
		q = q.Where("start_time >= ?", *filter.From)
	}
	if filter.To != nil {
		q = q.Where("start_time < ?", *filter.To)
	}
	q = q.Session(&gorm.Session{}) // ล็อกเงื่อนไขไว้ ใช้ซ้ำได้ทั้ง Count และ Find

	// ส่วน 3: นับทั้งหมด
	var total int64
	if err := q.Count(&total).Error; err != nil {
		return nil, 0, fmt.Errorf("count bookings for user %d: %w", userID, err)
	}

	// ส่วน 4: ดึงเฉพาะหน้าที่ขอ
	var models []BookingModel
	err := q.Order("start_time, id").
		Offset((filter.Page - 1) * filter.PageSize).
		Limit(filter.PageSize).
		Find(&models).Error
	if err != nil {
		return nil, 0, fmt.Errorf("list bookings for user %d: %w", userID, err)
	}

	//ส่วน 5: แปลง model -> domain
	bookings := make([]domain.Booking, len(models))
	for i, m := range models {
		bookings[i] = bookingToDomain(m)
	}
	return bookings, total, nil
}

func (r *BookingRepo) Cancel(ctx context.Context, id uint, cancelledBy uint, now time.Time) (bool, error) {
	res := r.db.WithContext(ctx).Model(&BookingModel{}).
		Where("id = ? AND status = ? AND start_time > ?", id, string(domain.BookingStatusActive), now).
		Updates(map[string]any{
			"status":       string(domain.BookingStatusCancelled),
			"cancelled_at": now,
			"cancelled_by": cancelledBy,
		})
	if res.Error != nil {
		return false, fmt.Errorf("cancel booking %d: %w", id, res.Error)
	}
	return res.RowsAffected == 1, nil
}

// ListActive คืนการจองที่ยัง active และคาบเกี่ยวกับช่วง [from, to)
func (r *BookingRepo) ListActive(ctx context.Context, from, to time.Time) ([]domain.Booking, error) {
	var models []BookingModel
	err := r.db.WithContext(ctx).
		Where("status = ?", domain.BookingStatusActive).
		Where("start_time < ? AND end_time > ?", to, from).
		Order("room_id, start_time").
		Find(&models).Error
	if err != nil {
		return nil, fmt.Errorf("list active bookings: %w", err)
	}

	bookings := make([]domain.Booking, len(models))
	for i, m := range models {
		bookings[i] = bookingToDomain(m)
	}
	return bookings, nil
}
