package service

import (
	"context"
	"errors"
	"testing"
	"time"

	"github.com/kalab/meeting-room-booking/internal/domain"
)

// test date : 1 ธ.ค. 2026 เวลา 02:00 UTC = 09:00 เวลาไทย
// (ต้องเป็นช่วงเช้าเวลาไทย การจองตัวอย่างและกรณี 4 ชั่วโมงจึงอยู่ในเวลาทำการ 08:00–20:00)
var testNow = time.Date(2026, 12, 1, 2, 0, 0, 0, time.UTC)

// newTestBooking คืนการจองที่ถูกทุกกฎ: เริ่มอีก1ชั่วโมง นาน1ชั่วโมง
func newTestBooking() *domain.Booking {
	return &domain.Booking{
		RoomID:    1,
		UserID:    1,
		Title:     "ประชุมทีม Dev",
		Attendees: 5,
		StartTime: testNow.Add(1 * time.Hour),
		EndTime:   testNow.Add(2 * time.Hour),
	}
}

// newTestService คืน service ที่ใช้ repo ปลอมและเวลาปลอม ห้องจุได้ 10 คน
func newTestService(booking *mockBookingRepo) *BookingService {
	rooms := &mockRoomRepo{room: &domain.Room{ID: 1, Capacity: 10, Status: domain.RoomStatusActive}}
	s := NewBookingService(booking, rooms)
	s.now = func() time.Time {
		return testNow
	}
	return s
}

// กรณีที่ 1: ข้อมูลถูกทุกอย่าง ต้องจองได้
func TestCreate_Success(t *testing.T) {
	booking := &mockBookingRepo{}
	s := newTestService(booking)

	err := s.Create(context.Background(), newTestBooking())

	if err != nil {
		t.Fatalf("ต้องจองได้ แต่ได้ error: %v", err)
	}
	if !booking.createCalled {
		t.Error("ต้องสั่งบันทึกการจอง")
	}
}

// กรณีที่ 2: คนเกินความจุ ต้องจองไม่ได้
func TestCreate_CapacityExceeded(t *testing.T) {
	bookings := &mockBookingRepo{}
	s := newTestService(bookings)
	booking := newTestBooking()
	booking.Attendees = 20

	err := s.Create(context.Background(), booking)

	if !errors.Is(err, domain.ErrCapacityExceeded) {
		t.Fatalf("ต้องได้ CAPACITY_EXCEEDED แต่ได้: %v", err)
	}
	if bookings.createCalled {
		t.Error("ต้องไม่สั่งบันทึกการจอง")
	}
}

// กรณีที่ 3: จองเวลาที่ผ่านไปแล้ว ต้องจองไม่ได้
func TestCreate_InPast(t *testing.T) {
	s := newTestService(&mockBookingRepo{})
	booking := newTestBooking()
	booking.StartTime = testNow.Add(-1 * time.Hour)

	err := s.Create(context.Background(), booking)

	if !errors.Is(err, domain.ErrBookingInPast) {
		t.Fatalf("ต้องได้ BOOKING_IN_PAST แต่ได้: %v", err)
	}
}

// กรณีที่ 4: จองสั้นกว่า 30 นาที ต้องจองไม่ได้
func TestCreate_TooShort(t *testing.T) {
	s := newTestService(&mockBookingRepo{})
	booking := newTestBooking()
	booking.EndTime = booking.StartTime.Add(20 * time.Minute)

	err := s.Create(context.Background(), booking)

	if !errors.Is(err, domain.ErrInvalidDuration) {
		t.Fatalf("ต้องได้ INVALID_DURATION แต่ได้: %v", err)
	}
}

// กรณีที่ 5: มีคนจองช่วงเวลานี้แล้ว ต้องจองไม่ได้
func TestCreate_RoomNotAvailable(t *testing.T) {
	s := newTestService(&mockBookingRepo{createErr: domain.ErrRoomNotAvailable})

	err := s.Create(context.Background(), newTestBooking())

	if !errors.Is(err, domain.ErrRoomNotAvailable) {
		t.Fatalf("ต้องได้ ROOM_NOT_AVAILABLE แต่ได้: %v", err)
	}
}

// กรณีที่ 6: พนักงานยกเลิกการจองของคนอื่น ต้องทำไม่ได้
func TestCancel_NotOwner(t *testing.T) {
	booking := newTestBooking() // เจ้าของคือ UserID 1
	booking.Status = domain.BookingStatusActive
	s := newTestService(&mockBookingRepo{booking: booking})
	user := domain.User{ID: 2, Role: domain.RoleEmployee}

	err := s.Cancel(context.Background(), user, 1)

	if !errors.Is(err, domain.ErrForbidden) {
		t.Fatalf("ต้องได้ FORBIDDEN แต่ได้: %v", err)
	}
}

func TestListSchedule_ToBeforeFrom(t *testing.T) {
	s := newTestService(&mockBookingRepo{})
	_, err := s.ListSchedule(context.Background(), testNow, testNow.Add(-1*time.Hour))
	if !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("ต้องได้ VALIDATION_ERROR แต่ได้: %v", err)
	}
}

func TestListSchedule_MoreThan7Days(t *testing.T) {
	s := newTestService(&mockBookingRepo{})
	_, err := s.ListSchedule(context.Background(), testNow, testNow.Add(7*24*time.Hour+time.Minute))
	if !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("ช่วงเกิน 7 วันต้องได้ VALIDATION_ERROR แต่ได้: %v", err)
	}
}

func TestListSchedule_Exactly7Days(t *testing.T) {
	s := newTestService(&mockBookingRepo{})
	_, err := s.ListSchedule(context.Background(), testNow, testNow.Add(7*24*time.Hour))
	if err != nil {
		t.Fatalf("ช่วงพอดี 7 วันต้องผ่าน แต่ได้: %v", err)
	}
}

func TestListSchedule_OK(t *testing.T) {
	s := newTestService(&mockBookingRepo{})
	_, err := s.ListSchedule(context.Background(), testNow, testNow.Add(24*time.Hour))
	if err != nil {
		t.Fatalf("ช่วง 1 วันต้องผ่าน แต่ได้: %v", err)
	}
}
