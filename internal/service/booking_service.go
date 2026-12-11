package service

import (
	"context"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/repository"
)

// BookingService เก็บกฎของการจอง
type BookingService struct {
	bookings repository.BookingRepository
	rooms    repository.RoomRepository
	now      func() time.Time
}

// NewBookingService สร้าง service ที่ใช้เวลาจริง
func NewBookingService(bookings repository.BookingRepository, rooms repository.RoomRepository) *BookingService {
	return &BookingService{
		bookings: bookings,
		rooms:    rooms,
		now:      time.Now,
	}
}

// Create ตรวจกฎการจองทั้งหมด แล้วบันทึกถ้าห้องว่าง
func (s *BookingService) Create(ctx context.Context, booking *domain.Booking) error {
	// 1. ข้อมูลที่ส่งมาถูกรูปแบบไหม
	if strings.TrimSpace(booking.Title) == "" {
		return domain.ErrValidation.WithMessage("กรุณาระบุหัวข้อการประชุม")
	}
	if utf8.RuneCountInString(booking.Title) > 200 {
		return domain.ErrValidation.WithMessage("หัวข้อการประชุมต้องมีความยาวไม่เกิน 200 ตัวอักษร")
	}

	if booking.Attendees <= 0 {
		return domain.ErrValidation.WithMessage("จำนวนผู้เข้าร่วมต้องมากกว่า 0")
	}
	if !booking.EndTime.After(booking.StartTime) {
		return domain.ErrValidation.WithMessage("เวลาสิ้นสุดต้องอยู่หลังเวลาเริ่ม")
	}

	// 2. ห้ามจองย้อนหลัง
	now := s.now()
	if booking.StartTime.Before(now) {
		return domain.ErrBookingInPast
	}

	// 3. ยาว 30 นาที – 4 ชั่วโมง
	duration := booking.EndTime.Sub(booking.StartTime)
	if duration < 30*time.Minute || duration > 4*time.Hour {
		return domain.ErrInvalidDuration
	}

	// 3.1 อยู่ในเวลาทำการ 08:00–20:00 เวลาไทย
	if !withinBusinessHours(booking.StartTime, booking.EndTime) {
		return domain.ErrOutsideBusinessHours
	}

	// 4. ล่วงหน้าไม่เกิน 30 วัน
	if booking.StartTime.After(now.AddDate(0, 0, 30)) {
		return domain.ErrBookingTooFarAhead
	}

	// 5. มีห้องนี้ไหม
	room, err := s.rooms.FindByID(ctx, booking.RoomID)
	if err != nil {
		return err
	}

	// 6. ห้องเปิดใช้งานไหม
	if !room.IsActive() {
		return domain.ErrRoomInactive
	}

	// 7. คนเกินความจุไหม
	if booking.Attendees > room.Capacity {
		return domain.ErrCapacityExceeded
	}

	// 8. บันทึก (repo lock ห้องและเช็คการจองซ้อน)
	booking.Status = domain.BookingStatusActive
	return s.bookings.CreateIfAvailable(ctx, booking)
}

// Cancel ยกเลิกการจอง ทำได้เฉพาะเจ้าของหรือ admin และต้องก่อนเวลาเริ่ม
func (s *BookingService) Cancel(ctx context.Context, user domain.User, bookingID uint) error {
	// 1. มีการจองนี้ไหม
	booking, err := s.bookings.FindByID(ctx, bookingID)
	if err != nil {
		return err
	}

	// 2. เป็นเจ้าของหรือ admin ไหม
	if booking.UserID != user.ID && !user.IsAdmin() {
		return domain.ErrForbidden
	}

	// 3. ถูกยกเลิกไปแล้วหรือยัง
	if !booking.IsBookingActive() {
		return domain.ErrBookingAlreadyCancelled
	}

	// 4. เริ่มไปแล้วหรือยัง
	now := s.now()
	if !booking.StartTime.After(now) {
		return domain.ErrBookingAlreadyStarted
	}

	// 5. ยกเลิกจริง
	cancelled, err := s.bookings.Cancel(ctx, bookingID, user.ID, now)
	if err != nil {
		return err
	}
	if !cancelled {
		return domain.ErrBookingAlreadyCancelled
	}
	return nil
}

// ListMine คืนการจองของผู้ใช้ พร้อมจำนวนทั้งหมด
// ปรับ Page และ PageSize ใน filter ให้อยู่ในช่วงที่อนุญาต
func (s *BookingService) ListMine(ctx context.Context, userID uint, filter *domain.BookingFilter) ([]domain.Booking, int64, error) {
	// 1. ถ้าส่งมาทั้ง from และ to: from ต้องอยู่ก่อน to
	if filter.From != nil && filter.To != nil && !filter.From.Before(*filter.To) {
		return nil, 0, domain.ErrValidation.WithMessage("from ต้องอยู่ก่อน to")
	}
	// 2. หน้าเริ่มต้นคือหน้า 1
	if filter.Page < 1 {
		filter.Page = 1
	}

	// 3. จำนวนต่อหน้า: ไม่ส่งมาใช้ 20 และห้ามเกิน 100
	if filter.PageSize < 1 {
		filter.PageSize = 20
	}
	if filter.PageSize > 100 {
		filter.PageSize = 100
	}

	// 4. ให้ repo ดึงข้อมูล
	return s.bookings.ListByUser(ctx, userID, *filter)
}

// ListSchedule คืนการจองที่ active ของทุกห้องในช่วงเวลาที่ขอ ไม่เกิน 7 วัน
func (s *BookingService) ListSchedule(ctx context.Context, from, to time.Time) ([]domain.Booking, error) {
	if !to.After(from) {
		return nil, domain.ErrValidation.WithMessage("to ต้องอยู่หลัง from")
	}
	if to.Sub(from) > 7*24*time.Hour {
		return nil, domain.ErrValidation.WithMessage("ช่วงเวลาต้องไม่เกิน 7 วัน")
	}
	return s.bookings.ListActive(ctx, from, to)
}
