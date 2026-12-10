package service

import (
	"context"
	"time"

	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/repository"
)

// mockRoomRepo คือ RoomRepository จำลอง คืนห้องที่กำหนดไว้เสมอ
type mockRoomRepo struct {
	repository.RoomRepository
	room *domain.Room
}

func (m *mockRoomRepo) FindByID(ctx context.Context, id uint) (*domain.Room, error) {
	return m.room, nil
}

// mockBookingRepo คือ BookingRepository จำลอง
type mockBookingRepo struct {
	repository.BookingRepository
	createErr    error           // error ที่อยากให้ CreateIfAvailable คืน
	createCalled bool            // ถูกสั่งบันทึกไหม
	booking      *domain.Booking //การจองที่อยากให้ FindByID คืน

}

func (m *mockBookingRepo) CreateIfAvailable(ctx context.Context, booking *domain.Booking) error {
	m.createCalled = true
	return m.createErr
}

func (m *mockBookingRepo) FindByID(ctx context.Context, id uint) (*domain.Booking, error) {
	return m.booking, nil
}

func (m *mockBookingRepo) ListActive(ctx context.Context, from, to time.Time) ([]domain.Booking, error) {
	return nil, nil
}
