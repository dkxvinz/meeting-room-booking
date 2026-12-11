package service

// test เพิ่มเติมของ BookingService: ครบทุกกฎใน Create / Cancel / ListMine
// ใช้ newTestService, newTestBooking, testNow จาก booking_service_test.go

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/kalab/meeting-room-booking/internal/domain"
)

// ---------- Create: ข้อมูลไม่ถูกต้อง → VALIDATION_ERROR และไม่บันทึก ----------

func TestCreate_Validation(t *testing.T) {
	cases := []struct {
		name   string
		modify func(b *domain.Booking)
	}{
		{"หัวข้อว่าง", func(b *domain.Booking) { b.Title = "   " }},
		{"หัวข้อยาวเกิน 200 ตัวอักษร", func(b *domain.Booking) { b.Title = strings.Repeat("ก", 201) }},
		{"ผู้เข้าร่วม 0 คน", func(b *domain.Booking) { b.Attendees = 0 }},
		{"เวลาจบเท่ากับเวลาเริ่ม", func(b *domain.Booking) { b.EndTime = b.StartTime }},
		{"เวลาจบก่อนเวลาเริ่ม", func(b *domain.Booking) { b.EndTime = b.StartTime.Add(-time.Hour) }},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := &mockBookingRepo{}
			booking := newTestBooking()
			tc.modify(booking)

			err := newTestService(repo).Create(context.Background(), booking)

			if !errors.Is(err, domain.ErrValidation) {
				t.Fatalf("ต้องได้ VALIDATION_ERROR แต่ได้: %v", err)
			}
			if repo.createCalled {
				t.Error("ข้อมูลผิดต้องไม่สั่งบันทึก")
			}
		})
	}
}

func TestCreate_Title200RunesOK(t *testing.T) {
	booking := newTestBooking()
	booking.Title = strings.Repeat("ก", 200) // นับเป็นตัวอักษร ไม่ใช่ byte (ภาษาไทย 1 ตัว = 3 byte)

	if err := newTestService(&mockBookingRepo{}).Create(context.Background(), booking); err != nil {
		t.Fatalf("หัวข้อ 200 ตัวอักษรต้องผ่าน แต่ได้: %v", err)
	}
}

// ---------- Create: ระยะเวลาและวันที่ ----------

func TestCreate_DurationBoundaries(t *testing.T) {
	cases := []struct {
		duration time.Duration
		wantErr  error
	}{
		{29 * time.Minute, domain.ErrInvalidDuration},
		{30 * time.Minute, nil},
		{4 * time.Hour, nil},
		{4*time.Hour + time.Minute, domain.ErrInvalidDuration},
	}
	for _, tc := range cases {
		t.Run(tc.duration.String(), func(t *testing.T) {
			booking := newTestBooking()
			booking.EndTime = booking.StartTime.Add(tc.duration)

			err := newTestService(&mockBookingRepo{}).Create(context.Background(), booking)

			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("ต้องได้ %v แต่ได้: %v", tc.wantErr, err)
			}
		})
	}
}

func TestCreate_StartNowIsOK(t *testing.T) {
	booking := newTestBooking()
	booking.StartTime = testNow // เริ่มตอนนี้พอดี ยังไม่ถือว่าย้อนหลัง
	booking.EndTime = testNow.Add(time.Hour)

	if err := newTestService(&mockBookingRepo{}).Create(context.Background(), booking); err != nil {
		t.Fatalf("เริ่มตอนนี้พอดีต้องจองได้ แต่ได้: %v", err)
	}
}

func TestCreate_TooFarAhead(t *testing.T) {
	booking := newTestBooking()
	booking.StartTime = testNow.AddDate(0, 0, 30).Add(time.Minute)
	booking.EndTime = booking.StartTime.Add(time.Hour)

	err := newTestService(&mockBookingRepo{}).Create(context.Background(), booking)

	if !errors.Is(err, domain.ErrBookingTooFarAhead) {
		t.Fatalf("ต้องได้ BOOKING_TOO_FAR_AHEAD แต่ได้: %v", err)
	}
}

func TestCreate_Exactly30DaysAheadOK(t *testing.T) {
	booking := newTestBooking()
	booking.StartTime = testNow.AddDate(0, 0, 30)
	booking.EndTime = booking.StartTime.Add(time.Hour)

	if err := newTestService(&mockBookingRepo{}).Create(context.Background(), booking); err != nil {
		t.Fatalf("ล่วงหน้า 30 วันพอดีต้องผ่าน แต่ได้: %v", err)
	}
}

// ---------- Create: เวลาทำการ 08:00–20:00 เวลาไทย ----------

func TestCreate_BusinessHours(t *testing.T) {
	// วันที่ 2 ธ.ค. 2026 ตามเวลาไทย (testNow = 1 ธ.ค. 09:00 ไทย จึงไม่ย้อนหลังและไม่เกิน 30 วัน)
	thai := func(hour, minute int) time.Time {
		return time.Date(2026, 12, 2, hour, minute, 0, 0, thaiTime)
	}
	cases := []struct {
		name       string
		start, end time.Time
		wantErr    error
	}{
		{"เริ่ม 08:00 พอดี", thai(8, 0), thai(9, 0), nil},
		{"จบ 20:00 พอดี", thai(19, 0), thai(20, 0), nil},
		{"เริ่มก่อน 08:00", thai(7, 30), thai(8, 30), domain.ErrOutsideBusinessHours},
		{"จบเลย 20:00", thai(19, 30), thai(20, 30), domain.ErrOutsideBusinessHours},
		{"ข้ามเที่ยงคืน", thai(23, 0), thai(24, 0), domain.ErrOutsideBusinessHours},
		// ส่งมาเป็น UTC: 01:00 UTC = 08:00 ไทย → ผ่าน, 00:30 UTC = 07:30 ไทย → ไม่ผ่าน
		{"เวลา UTC ที่ตรงกับ 08:00 ไทย", thai(8, 0).UTC(), thai(9, 0).UTC(), nil},
		{"เวลา UTC ที่ตรงกับ 07:30 ไทย", thai(7, 30).UTC(), thai(8, 30).UTC(), domain.ErrOutsideBusinessHours},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := &mockBookingRepo{}
			booking := newTestBooking()
			booking.StartTime, booking.EndTime = tc.start, tc.end

			err := newTestService(repo).Create(context.Background(), booking)

			if !errors.Is(err, tc.wantErr) {
				t.Fatalf("ต้องได้ %v แต่ได้: %v", tc.wantErr, err)
			}
			if tc.wantErr != nil && repo.createCalled {
				t.Error("นอกเวลาทำการต้องไม่สั่งบันทึก")
			}
		})
	}
}

// ---------- Create: ห้อง ----------

func TestCreate_RoomNotFound(t *testing.T) {
	s := NewBookingService(&mockBookingRepo{}, &mockRoomRepo{findErr: domain.ErrRoomNotFound})
	s.now = func() time.Time { return testNow }

	err := s.Create(context.Background(), newTestBooking())

	if !errors.Is(err, domain.ErrRoomNotFound) {
		t.Fatalf("ต้องได้ ROOM_NOT_FOUND แต่ได้: %v", err)
	}
}

func TestCreate_RoomInactive(t *testing.T) {
	repo := &mockBookingRepo{}
	s := NewBookingService(repo, &mockRoomRepo{room: &domain.Room{ID: 1, Capacity: 10, Status: domain.RoomStatusInactive}})
	s.now = func() time.Time { return testNow }

	err := s.Create(context.Background(), newTestBooking())

	if !errors.Is(err, domain.ErrRoomInactive) {
		t.Fatalf("ต้องได้ ROOM_INACTIVE แต่ได้: %v", err)
	}
	if repo.createCalled {
		t.Error("ห้องปิดต้องไม่สั่งบันทึก")
	}
}

func TestCreate_CapacityExactlyFullOK(t *testing.T) {
	booking := newTestBooking()
	booking.Attendees = 10 // ห้องจุ 10 คนพอดี

	if err := newTestService(&mockBookingRepo{}).Create(context.Background(), booking); err != nil {
		t.Fatalf("คนเท่าความจุพอดีต้องจองได้ แต่ได้: %v", err)
	}
}

func TestCreate_SetsStatusActive(t *testing.T) {
	booking := newTestBooking()
	booking.Status = domain.BookingStatusCancelled // ผู้ใช้ส่งมาเองก็ไม่มีผล

	if err := newTestService(&mockBookingRepo{}).Create(context.Background(), booking); err != nil {
		t.Fatalf("ต้องจองได้ แต่ได้: %v", err)
	}
	if booking.Status != domain.BookingStatusActive {
		t.Errorf("การจองใหม่ต้องเป็น active แต่เป็น %q", booking.Status)
	}
}

// ---------- Cancel ----------

// activeBooking คืนการจองของ user 1 ที่ยังไม่เริ่ม
func activeBooking() *domain.Booking {
	b := newTestBooking()
	b.ID = 1
	b.Status = domain.BookingStatusActive
	return b
}

var (
	owner = domain.User{ID: 1, Role: domain.RoleEmployee}
	admin = domain.User{ID: 9, Role: domain.RoleAdmin}
)

func TestCancel_OwnerSuccess(t *testing.T) {
	repo := &mockBookingRepo{booking: activeBooking(), cancelResult: true}

	if err := newTestService(repo).Cancel(context.Background(), owner, 1); err != nil {
		t.Fatalf("เจ้าของต้องยกเลิกได้ แต่ได้: %v", err)
	}
	if !repo.cancelCalled || repo.cancelledBy != owner.ID {
		t.Errorf("ต้องสั่งยกเลิกโดย user %d (called=%v by=%d)", owner.ID, repo.cancelCalled, repo.cancelledBy)
	}
}

func TestCancel_AdminCanCancelOthers(t *testing.T) {
	repo := &mockBookingRepo{booking: activeBooking(), cancelResult: true}

	if err := newTestService(repo).Cancel(context.Background(), admin, 1); err != nil {
		t.Fatalf("admin ต้องยกเลิกของคนอื่นได้ แต่ได้: %v", err)
	}
	if repo.cancelledBy != admin.ID {
		t.Errorf("ต้องบันทึกว่า admin เป็นคนยกเลิก แต่ได้ %d", repo.cancelledBy)
	}
}

func TestCancel_NotFound(t *testing.T) {
	repo := &mockBookingRepo{findErr: domain.ErrBookingNotFound}

	err := newTestService(repo).Cancel(context.Background(), owner, 99)

	if !errors.Is(err, domain.ErrBookingNotFound) {
		t.Fatalf("ต้องได้ BOOKING_NOT_FOUND แต่ได้: %v", err)
	}
}

func TestCancel_AlreadyCancelled(t *testing.T) {
	booking := activeBooking()
	booking.Status = domain.BookingStatusCancelled
	repo := &mockBookingRepo{booking: booking}

	err := newTestService(repo).Cancel(context.Background(), owner, 1)

	if !errors.Is(err, domain.ErrBookingAlreadyCancelled) {
		t.Fatalf("ต้องได้ BOOKING_ALREADY_CANCELLED แต่ได้: %v", err)
	}
	if repo.cancelCalled {
		t.Error("ยกเลิกไปแล้วต้องไม่สั่งยกเลิกซ้ำ")
	}
}

func TestCancel_AlreadyStarted(t *testing.T) {
	booking := activeBooking()
	booking.StartTime = testNow // เริ่มตอนนี้พอดี = ยกเลิกไม่ได้แล้ว
	repo := &mockBookingRepo{booking: booking}

	err := newTestService(repo).Cancel(context.Background(), owner, 1)

	if !errors.Is(err, domain.ErrBookingAlreadyStarted) {
		t.Fatalf("ต้องได้ BOOKING_ALREADY_STARTED แต่ได้: %v", err)
	}
}

// มีคนยกเลิกตัดหน้าระหว่างที่ตรวจกฎ (repo คืน false) → แจ้งว่ายกเลิกไปแล้ว
func TestCancel_RaceAlreadyCancelled(t *testing.T) {
	repo := &mockBookingRepo{booking: activeBooking(), cancelResult: false}

	err := newTestService(repo).Cancel(context.Background(), owner, 1)

	if !errors.Is(err, domain.ErrBookingAlreadyCancelled) {
		t.Fatalf("ต้องได้ BOOKING_ALREADY_CANCELLED แต่ได้: %v", err)
	}
}

func TestCancel_RepoError(t *testing.T) {
	dbErr := errors.New("db down")
	repo := &mockBookingRepo{booking: activeBooking(), cancelErr: dbErr}

	if err := newTestService(repo).Cancel(context.Background(), owner, 1); !errors.Is(err, dbErr) {
		t.Fatalf("ต้องส่ง error ของ repo ต่อ แต่ได้: %v", err)
	}
}

// ---------- ListMine ----------

func TestListMine_DefaultsAndLimits(t *testing.T) {
	cases := []struct {
		name               string
		page, pageSize     int
		wantPage, wantSize int
	}{
		{"ไม่ส่งมา ใช้หน้า 1 หน้าละ 20", 0, 0, 1, 20},
		{"ค่าติดลบ ใช้ค่าเริ่มต้น", -3, -1, 1, 20},
		{"เกิน 100 ต่อหน้า ลดเหลือ 100", 2, 500, 2, 100},
		{"ค่าปกติ ใช้ตามที่ส่งมา", 3, 10, 3, 10},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := &mockBookingRepo{}
			filter := domain.BookingFilter{Page: tc.page, PageSize: tc.pageSize}

			if _, _, err := newTestService(repo).ListMine(context.Background(), 1, &filter); err != nil {
				t.Fatalf("ไม่ควรมี error: %v", err)
			}
			if repo.listFilter.Page != tc.wantPage || repo.listFilter.PageSize != tc.wantSize {
				t.Errorf("ต้องได้ page=%d size=%d แต่ได้ page=%d size=%d",
					tc.wantPage, tc.wantSize, repo.listFilter.Page, repo.listFilter.PageSize)
			}
			// handler ใช้ค่าใน filter ตอบ meta จึงต้องแก้ค่าที่ส่งเข้ามาด้วย
			if filter.Page != tc.wantPage || filter.PageSize != tc.wantSize {
				t.Error("ต้องแก้ค่าใน filter ที่ส่งเข้ามาด้วย")
			}
		})
	}
}

func TestListMine_FromNotBeforeTo(t *testing.T) {
	from := testNow
	to := testNow // from == to ไม่ผ่าน
	filter := domain.BookingFilter{From: &from, To: &to}

	_, _, err := newTestService(&mockBookingRepo{}).ListMine(context.Background(), 1, &filter)

	if !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("ต้องได้ VALIDATION_ERROR แต่ได้: %v", err)
	}
}

func TestListMine_OnlyFromIsOK(t *testing.T) {
	from := testNow
	filter := domain.BookingFilter{From: &from}

	if _, _, err := newTestService(&mockBookingRepo{}).ListMine(context.Background(), 1, &filter); err != nil {
		t.Fatalf("ส่ง from อย่างเดียวต้องผ่าน แต่ได้: %v", err)
	}
}
