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
	room    *domain.Room
	findErr error // error ที่อยากให้ FindByID คืน เช่น ErrRoomNotFound
}

func (m *mockRoomRepo) FindByID(ctx context.Context, id uint) (*domain.Room, error) {
	if m.findErr != nil {
		return nil, m.findErr
	}
	return m.room, nil
}

// mockBookingRepo คือ BookingRepository จำลอง
type mockBookingRepo struct {
	repository.BookingRepository
	createErr    error           // error ที่อยากให้ CreateIfAvailable คืน
	createCalled bool            // ถูกสั่งบันทึกไหม
	booking      *domain.Booking //การจองที่อยากให้ FindByID คืน
	findErr      error           // error ที่อยากให้ FindByID คืน เช่น ErrBookingNotFound

	cancelResult bool  // ค่าที่ Cancel คืน (false = มีคนยกเลิกไปก่อนแล้ว)
	cancelErr    error // error ที่อยากให้ Cancel คืน
	cancelCalled bool  // ถูกสั่งยกเลิกไหม
	cancelledBy  uint  // id ของคนที่สั่งยกเลิก

	listFilter domain.BookingFilter // filter ที่ ListByUser ได้รับ
}

func (m *mockBookingRepo) CreateIfAvailable(ctx context.Context, booking *domain.Booking) error {
	m.createCalled = true
	return m.createErr
}

func (m *mockBookingRepo) FindByID(ctx context.Context, id uint) (*domain.Booking, error) {
	if m.findErr != nil {
		return nil, m.findErr
	}
	return m.booking, nil
}

func (m *mockBookingRepo) Cancel(ctx context.Context, id uint, cancelledBy uint, now time.Time) (bool, error) {
	m.cancelCalled = true
	m.cancelledBy = cancelledBy
	return m.cancelResult, m.cancelErr
}

func (m *mockBookingRepo) ListByUser(ctx context.Context, userID uint, filter domain.BookingFilter) ([]domain.Booking, int64, error) {
	m.listFilter = filter
	return nil, 0, nil
}

func (m *mockBookingRepo) ListActive(ctx context.Context, from, to time.Time) ([]domain.Booking, error) {
	return nil, nil
}
