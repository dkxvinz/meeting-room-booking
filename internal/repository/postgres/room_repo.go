package postgres

import (
	"context"
	"errors"
	"fmt"
	"time"

	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/repository"
	"gorm.io/gorm"
)

type RoomRepo struct {
	db *gorm.DB
}

var _ repository.RoomRepository = (*RoomRepo)(nil)

func NewRoomRepo(db *gorm.DB) *RoomRepo {
	return &RoomRepo{db: db}
}

func (r *RoomRepo) Create(ctx context.Context, room *domain.Room) error {
	m := roomFromDomain(room)
	err := r.db.WithContext(ctx).Create(&m).Error
	if errors.Is(err, gorm.ErrDuplicatedKey) {
		return domain.ErrRoomNameTaken
	}
	if err != nil {
		return fmt.Errorf("create room: %w", err)
	}
	*room = roomToDomain(m) // ส่ง ID/CreatedAt ที่ DB สร้างกลับไปให้ผู้เรียก
	return nil
}

func (r *RoomRepo) Update(ctx context.Context, room *domain.Room) error {
	m := roomFromDomain(room)
	res := r.db.WithContext(ctx).Model(&RoomModel{ID: room.ID}).Select("name", "building", "floor", "capacity", "status").Updates(&m)
	if errors.Is(res.Error, gorm.ErrDuplicatedKey) {
		return domain.ErrRoomNameTaken
	}
	if res.Error != nil {
		return fmt.Errorf("update room %d: %w", room.ID, res.Error)
	}
	if res.RowsAffected == 0 {
		return domain.ErrRoomNotFound
	}
	return nil
}

func (r *RoomRepo) FindByID(ctx context.Context, id uint) (*domain.Room, error) {
	var m RoomModel
	err := r.db.WithContext(ctx).First(&m, id).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, domain.ErrRoomNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("find room %d: %w", id, err)
	}
	room := roomToDomain(m)
	return &room, nil
}

func (r *RoomRepo) List(ctx context.Context) ([]domain.Room, error) {
	var ms []RoomModel
	if err := r.db.WithContext(ctx).Order("building,name").Find(&ms).Error; err != nil {
		return nil, fmt.Errorf("list rooms: %w", err)
	}
	rooms := make([]domain.Room, 0, len(ms))
	for _, m := range ms {
		rooms = append(rooms, roomToDomain(m))
	}
	return rooms, nil
}

// FindAvailable คืนห้องที่ active, จุคนได้พอ และไม่มีการจอง active ที่เวลาทับกัน
func (r *RoomRepo) FindAvailable(ctx context.Context, start, end time.Time, attendees int) ([]domain.Room, error) {
	var ms []RoomModel
	err := r.db.WithContext(ctx).
		Where("status = ?", string(domain.RoomStatusActive)).
		Where("capacity >= ?", attendees).
		Where(`NOT EXISTS (
	SELECT 1 FROM bookings b
	Where b.room_id = rooms.id
	  AND b.status = ?
	  AND b.start_time < ?
	  AND b.end_time > ?)`,
			string(domain.BookingStatusActive), end, start).
		Order("capacity,building, name").
		Find(&ms).Error
	if err != nil {
		return nil, fmt.Errorf("find available rooms: %w", err)
	}
	rooms := make([]domain.Room, 0, len(ms))
	for _, m := range ms {
		rooms = append(rooms, roomToDomain(m))
	}
	return rooms, nil
}
