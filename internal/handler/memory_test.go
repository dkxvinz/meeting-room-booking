package handler_test

// repository ปลอมเก็บข้อมูลในหน่วยความจำ ใช้แทน PostgreSQL ใน test ของ handler
// ทำงานตามกฎเดียวกับ repo จริงแบบง่าย ๆ (ชื่อห้องซ้ำ, การจองซ้อน, กรองช่วงเวลา, แบ่งหน้า)
// การกันจองซ้อนพร้อมกันจริง (lock) ทดสอบกับฐานข้อมูลจริงใน postgres/booking_concurrency_test.go

import (
	"context"
	"sort"
	"time"

	"github.com/kalab/meeting-room-booking/internal/domain"
)

type memUsers struct{ users []domain.User }

func (m *memUsers) FindByID(ctx context.Context, id uint) (*domain.User, error) {
	for _, u := range m.users {
		if u.ID == id {
			found := u
			return &found, nil
		}
	}
	return nil, domain.ErrUserNotFound
}

func (m *memUsers) List(ctx context.Context) ([]domain.User, error) { return m.users, nil }

type memRooms struct {
	rooms    []domain.Room
	bookings *memBookings // ใช้เช็กห้องว่างใน FindAvailable
}

func (m *memRooms) Create(ctx context.Context, room *domain.Room) error {
	for _, r := range m.rooms {
		if r.Name == room.Name && r.Building == room.Building {
			return domain.ErrRoomNameTaken
		}
	}
	room.ID = uint(len(m.rooms) + 1)
	m.rooms = append(m.rooms, *room)
	return nil
}

func (m *memRooms) Update(ctx context.Context, room *domain.Room) error {
	for i := range m.rooms {
		if m.rooms[i].ID == room.ID {
			m.rooms[i] = *room
			return nil
		}
	}
	return domain.ErrRoomNotFound
}

func (m *memRooms) FindByID(ctx context.Context, id uint) (*domain.Room, error) {
	for _, r := range m.rooms {
		if r.ID == id {
			found := r
			return &found, nil
		}
	}
	return nil, domain.ErrRoomNotFound
}

func (m *memRooms) List(ctx context.Context) ([]domain.Room, error) { return m.rooms, nil }

func (m *memRooms) FindAvailable(ctx context.Context, start, end time.Time, attendees int) ([]domain.Room, error) {
	var res []domain.Room
	for _, r := range m.rooms {
		if r.IsActive() && r.Capacity >= attendees && !m.bookings.overlaps(r.ID, start, end) {
			res = append(res, r)
		}
	}
	return res, nil
}

type memBookings struct{ bookings []domain.Booking }

// overlaps: มีการจอง active ของห้องนี้ที่ทับช่วง [start, end) ไหม
func (m *memBookings) overlaps(roomID uint, start, end time.Time) bool {
	for _, b := range m.bookings {
		if b.RoomID == roomID && b.IsBookingActive() && b.StartTime.Before(end) && b.EndTime.After(start) {
			return true
		}
	}
	return false
}

func (m *memBookings) CreateIfAvailable(ctx context.Context, booking *domain.Booking) error {
	if m.overlaps(booking.RoomID, booking.StartTime, booking.EndTime) {
		return domain.ErrRoomNotAvailable
	}
	booking.ID = uint(len(m.bookings) + 1)
	m.bookings = append(m.bookings, *booking)
	return nil
}

func (m *memBookings) FindByID(ctx context.Context, id uint) (*domain.Booking, error) {
	for _, b := range m.bookings {
		if b.ID == id {
			found := b
			return &found, nil
		}
	}
	return nil, domain.ErrBookingNotFound
}

func (m *memBookings) ListByUser(ctx context.Context, userID uint, f domain.BookingFilter) ([]domain.Booking, int64, error) {
	var mine []domain.Booking
	for _, b := range m.bookings {
		if b.UserID != userID ||
			(f.From != nil && b.StartTime.Before(*f.From)) ||
			(f.To != nil && !b.StartTime.Before(*f.To)) {
			continue
		}
		mine = append(mine, b)
	}
	sort.Slice(mine, func(i, j int) bool { return mine[i].StartTime.Before(mine[j].StartTime) })

	total := int64(len(mine))
	start := min((f.Page-1)*f.PageSize, len(mine))
	end := min(start+f.PageSize, len(mine))
	return mine[start:end], total, nil
}

func (m *memBookings) Cancel(ctx context.Context, id uint, cancelledBy uint, now time.Time) (bool, error) {
	for i := range m.bookings {
		b := &m.bookings[i]
		if b.ID == id && b.IsBookingActive() && b.StartTime.After(now) {
			b.Status = domain.BookingStatusCancelled
			b.CancelledAt = &now
			b.CancelledBy = &cancelledBy
			return true, nil
		}
	}
	return false, nil
}

func (m *memBookings) ListActive(ctx context.Context, from, to time.Time) ([]domain.Booking, error) {
	var res []domain.Booking
	for _, b := range m.bookings {
		if b.IsBookingActive() && b.StartTime.Before(to) && b.EndTime.After(from) {
			res = append(res, b)
		}
	}
	return res, nil
}
