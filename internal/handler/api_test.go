package handler_test

// test ระดับ HTTP: ยิง request จริงเข้า Fiber app ตัวเดียวกับ main.go (handler.NewApp)
// แต่ใช้ repository ปลอมในหน่วยความจำ (memory_test.go) ไม่ต้องเปิดฐานข้อมูล
// เช็กสิ่งที่ api-spec สัญญาไว้: status code, รูป JSON, error code, สิทธิ์, และ X-User-ID

import (
	"encoding/json"
	"fmt"
	"io"
	"net/http"
	"net/http/httptest"
	"net/url"
	"strings"
	"testing"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/handler"
)

// ข้อมูลสำหรับ test เท่านั้น
const (
	somchai = "1" // พนักงาน
	suda    = "2" // พนักงาน
	admin   = "5" // ผู้ดูแล
)

type testServer struct {
	app      *fiber.App
	bookings *memBookings
}

func newServer(t *testing.T) *testServer {
	t.Helper()
	users := &memUsers{users: []domain.User{
		{ID: 1, Name: "Somchai", Email: "somchai@example.com", Role: domain.RoleEmployee},
		{ID: 2, Name: "Suda", Email: "suda@example.com", Role: domain.RoleEmployee},
		{ID: 5, Name: "Admin1", Email: "admin1@example.com", Role: domain.RoleAdmin},
	}}
	bookings := &memBookings{}
	rooms := &memRooms{bookings: bookings, rooms: []domain.Room{
		{ID: 1, Name: "Meeting 1", Building: "A", Floor: "3", Capacity: 20, Status: domain.RoomStatusActive},
		{ID: 2, Name: "Meeting 2", Building: "B", Floor: "3", Capacity: 8, Status: domain.RoomStatusActive},
		{ID: 3, Name: "Meeting 4", Building: "D", Floor: "2", Capacity: 40, Status: domain.RoomStatusInactive},
	}}
	return &testServer{app: handler.NewApp(users, rooms, bookings), bookings: bookings}
}

type response struct {
	status int
	body   map[string]any
}

// errorCode คืน error.code จาก body (ว่าง = ไม่ใช่ error)
func (r response) errorCode() string {
	e, _ := r.body["error"].(map[string]any)
	code, _ := e["code"].(string)
	return code
}

func (r response) data() map[string]any {
	d, _ := r.body["data"].(map[string]any)
	return d
}

func (r response) list() []any {
	d, _ := r.body["data"].([]any)
	return d
}

// do ยิง request · userID ว่าง = ไม่ส่ง X-User-ID · body nil = ไม่มี body
func (s *testServer) do(t *testing.T, method, path, userID string, body any) response {
	t.Helper()
	var reader io.Reader
	if body != nil {
		if raw, ok := body.(string); ok {
			reader = strings.NewReader(raw)
		} else {
			b, err := json.Marshal(body)
			if err != nil {
				t.Fatal(err)
			}
			reader = strings.NewReader(string(b))
		}
	}
	req := httptest.NewRequest(method, path, reader)
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if userID != "" {
		req.Header.Set("X-User-ID", userID)
	}

	res, err := s.app.Test(req)
	if err != nil {
		t.Fatalf("%s %s: %v", method, path, err)
	}
	defer res.Body.Close()

	out := response{status: res.StatusCode}
	raw, _ := io.ReadAll(res.Body)
	if len(raw) > 0 {
		if err := json.Unmarshal(raw, &out.body); err != nil {
			t.Fatalf("%s %s: body ไม่ใช่ JSON: %s", method, path, raw)
		}
	}
	return out
}

func expectStatus(t *testing.T, r response, status int, code string) {
	t.Helper()
	if r.status != status || r.errorCode() != code {
		t.Fatalf("ต้องได้ %d %q แต่ได้ %d %q body=%v", status, code, r.status, r.errorCode(), r.body)
	}
}

// เวลาในอนาคตที่จองได้ (BookingService ใช้เวลาจริง): พรุ่งนี้ + ชั่วโมงที่กำหนด ปัดเป็นต้นชั่วโมง UTC
func future(hour int) time.Time {
	return time.Now().UTC().Add(24 * time.Hour).Truncate(24 * time.Hour).Add(time.Duration(hour) * time.Hour)
}

func bookingBody(roomID int, start time.Time, minutes int, attendees int) map[string]any {
	return map[string]any{
		"room_id":    roomID,
		"title":      "ประชุมทีม",
		"attendees":  attendees,
		"start_time": start.Format(time.RFC3339),
		"end_time":   start.Add(time.Duration(minutes) * time.Minute).Format(time.RFC3339),
	}
}

// ---------- พื้นฐาน / Auth ----------

func TestHealthAndUsersNeedNoHeader(t *testing.T) {
	s := newServer(t)

	expectStatus(t, s.do(t, "GET", "/health", "", nil), 200, "")

	r := s.do(t, "GET", "/api/v1/users", "", nil)
	expectStatus(t, r, 200, "")
	if len(r.list()) != 3 {
		t.Fatalf("ต้องได้ผู้ใช้ 3 คน แต่ได้ %d", len(r.list()))
	}
	first := r.list()[0].(map[string]any)
	if first["name"] != "Somchai" || first["role"] != "employee" {
		t.Errorf("ข้อมูลผู้ใช้ไม่ตรง: %v", first)
	}
	// รายชื่อเปิดให้ทุกคนเห็น จึงต้องไม่ส่งอีเมลออกไป
	if _, hasEmail := first["email"]; hasEmail {
		t.Error("GET /users ต้องไม่ส่ง email")
	}
}

func TestAuth(t *testing.T) {
	s := newServer(t)

	for name, userID := range map[string]string{"ไม่ส่ง header": "", "ไม่ใช่ตัวเลข": "abc", "ติดลบ": "-1", "ไม่มีผู้ใช้นี้": "999"} {
		t.Run(name, func(t *testing.T) {
			expectStatus(t, s.do(t, "GET", "/api/v1/rooms", userID, nil), 401, "UNAUTHENTICATED")
		})
	}

	r := s.do(t, "GET", "/me", admin, nil)
	expectStatus(t, r, 200, "")
	if r.body["name"] != "Admin1" || r.body["role"] != "admin" {
		t.Errorf("/me ต้องคืนผู้ใช้ที่เรียก แต่ได้ %v", r.body)
	}
}

func TestUnknownRoute(t *testing.T) {
	expectStatus(t, newServer(t).do(t, "GET", "/api/v1/nope", somchai, nil), 404, "REQUEST_ERROR")
}

// ---------- ห้อง ----------

func TestListRooms(t *testing.T) {
	r := newServer(t).do(t, "GET", "/api/v1/rooms", somchai, nil)
	expectStatus(t, r, 200, "")
	if len(r.list()) != 3 {
		t.Fatalf("ต้องได้ทุกห้องรวมห้องที่ปิด (3) แต่ได้ %d", len(r.list()))
	}
	room := r.list()[0].(map[string]any)
	for _, key := range []string{"id", "name", "building", "floor", "capacity", "status"} {
		if _, ok := room[key]; !ok {
			t.Errorf("ห้องต้องมี field %q: %v", key, room)
		}
	}
}

func TestFindAvailableRooms(t *testing.T) {
	s := newServer(t)
	start := future(2)
	query := func(attendees string) string {
		return "/api/v1/rooms/available?" + url.Values{
			"start":     {start.Format(time.RFC3339)},
			"end":       {start.Add(time.Hour).Format(time.RFC3339)},
			"attendees": {attendees},
		}.Encode()
	}

	// Meeting 1 ถูกจองช่วงนั้น → เหลือ Meeting 2 (จุ 8) · Meeting 4 ปิดอยู่
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings", somchai, bookingBody(1, start, 60, 5)), 201, "")
	r := s.do(t, "GET", query("5"), suda, nil)
	expectStatus(t, r, 200, "")
	if len(r.list()) != 1 || r.list()[0].(map[string]any)["name"] != "Meeting 2" {
		t.Fatalf("ต้องเหลือแค่ Meeting 2 แต่ได้ %v", r.list())
	}

	// 10 คน → Meeting 2 จุไม่พอ → ว่างเปล่า แต่ data ต้องเป็น [] ไม่ใช่ null
	r = s.do(t, "GET", query("10"), suda, nil)
	if r.list() == nil || len(r.list()) != 0 {
		t.Fatalf("ไม่มีห้องว่างต้องได้ data: [] แต่ได้ %v", r.body)
	}

	expectStatus(t, s.do(t, "GET", "/api/v1/rooms/available?start=bad&end=bad&attendees=1", suda, nil), 400, "VALIDATION_ERROR")
	expectStatus(t, s.do(t, "GET", query("abc"), suda, nil), 400, "VALIDATION_ERROR")
	expectStatus(t, s.do(t, "GET", query("0"), suda, nil), 400, "VALIDATION_ERROR")
}

func TestCreateRoom(t *testing.T) {
	s := newServer(t)
	room := map[string]any{"name": "Meeting 9", "building": "A", "floor": "5", "capacity": 12}

	expectStatus(t, s.do(t, "POST", "/api/v1/rooms", somchai, room), 403, "FORBIDDEN")

	r := s.do(t, "POST", "/api/v1/rooms", admin, room)
	expectStatus(t, r, 201, "")
	if r.data()["status"] != "active" || r.data()["id"] == nil {
		t.Errorf("ห้องใหม่ต้องมี id และเป็น active: %v", r.data())
	}

	expectStatus(t, s.do(t, "POST", "/api/v1/rooms", admin, room), 409, "ROOM_NAME_TAKEN")
	expectStatus(t, s.do(t, "POST", "/api/v1/rooms", admin, `{"name":`), 400, "VALIDATION_ERROR")

	r = s.do(t, "POST", "/api/v1/rooms", admin, map[string]any{"name": "X", "building": "A", "floor": "1", "capacity": 0})
	expectStatus(t, r, 400, "VALIDATION_ERROR")
	if msg := r.body["error"].(map[string]any)["message"]; msg != "ความจุต้องอยู่ระหว่าง 1 ถึง 1000" {
		t.Errorf("ข้อความ error ต้องบอกว่าผิดตรงไหน แต่ได้ %v", msg)
	}
}

func TestUpdateRoom(t *testing.T) {
	s := newServer(t)

	r := s.do(t, "PATCH", "/api/v1/rooms/2", admin, map[string]any{"capacity": 10})
	expectStatus(t, r, 200, "")
	if r.data()["capacity"] != float64(10) || r.data()["name"] != "Meeting 2" {
		t.Errorf("ต้องแก้แค่ความจุ แต่ได้ %v", r.data())
	}

	expectStatus(t, s.do(t, "PATCH", "/api/v1/rooms/2", somchai, map[string]any{"capacity": 10}), 403, "FORBIDDEN")
	expectStatus(t, s.do(t, "PATCH", "/api/v1/rooms/99", admin, map[string]any{"capacity": 10}), 404, "ROOM_NOT_FOUND")
	expectStatus(t, s.do(t, "PATCH", "/api/v1/rooms/abc", admin, map[string]any{"capacity": 10}), 400, "VALIDATION_ERROR")
	expectStatus(t, s.do(t, "PATCH", "/api/v1/rooms/2", admin, map[string]any{"status": "deleted"}), 400, "VALIDATION_ERROR")
}

func TestDeactivateRoomThenCannotBook(t *testing.T) {
	s := newServer(t)

	expectStatus(t, s.do(t, "POST", "/api/v1/rooms/1/deactivate", somchai, nil), 403, "FORBIDDEN")
	r := s.do(t, "POST", "/api/v1/rooms/1/deactivate", admin, nil)
	expectStatus(t, r, 200, "")
	if r.data()["status"] != "inactive" {
		t.Fatalf("ต้องเป็น inactive แต่ได้ %v", r.data())
	}

	expectStatus(t, s.do(t, "POST", "/api/v1/bookings", somchai, bookingBody(1, future(2), 60, 5)), 422, "ROOM_INACTIVE")
	expectStatus(t, s.do(t, "POST", "/api/v1/rooms/99/deactivate", admin, nil), 404, "ROOM_NOT_FOUND")
}

// ---------- การจอง ----------

func TestCreateBooking(t *testing.T) {
	s := newServer(t)
	start := future(2)

	r := s.do(t, "POST", "/api/v1/bookings", somchai, bookingBody(1, start, 60, 5))
	expectStatus(t, r, 201, "")
	d := r.data()
	if d["user_id"] != float64(1) || d["status"] != "active" || d["start_time"] != start.Format(time.RFC3339) {
		t.Errorf("ผลการจองไม่ตรง (เจ้าของต้องเป็นคนที่เรียก, เวลาเป็น UTC): %v", d)
	}

	// ทับเวลาเดิมบางส่วน → 409 · ต่อท้ายพอดี → จองได้
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings", suda, bookingBody(1, start.Add(30*time.Minute), 60, 5)), 409, "ROOM_NOT_AVAILABLE")
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings", suda, bookingBody(1, start.Add(time.Hour), 60, 5)), 201, "")
}

func TestCreateBookingRules(t *testing.T) {
	s := newServer(t)
	cases := []struct {
		name   string
		body   any
		status int
		code   string
	}{
		{"JSON พัง", `{"room_id":`, 400, "VALIDATION_ERROR"},
		{"ไม่มีหัวข้อ", map[string]any{"room_id": 1, "attendees": 1, "start_time": future(2), "end_time": future(3)}, 400, "VALIDATION_ERROR"},
		{"ไม่มีห้องนี้", bookingBody(99, future(2), 60, 5), 404, "ROOM_NOT_FOUND"},
		{"คนเกินความจุ", bookingBody(2, future(2), 60, 9), 422, "CAPACITY_EXCEEDED"},
		{"สั้นกว่า 30 นาที", bookingBody(1, future(2), 20, 5), 422, "INVALID_DURATION"},
		{"นานกว่า 4 ชั่วโมง", bookingBody(1, future(2), 241, 5), 422, "INVALID_DURATION"},
		{"ย้อนหลัง", bookingBody(1, time.Now().UTC().Add(-2*time.Hour), 60, 5), 422, "BOOKING_IN_PAST"},
		{"ล่วงหน้าเกิน 30 วัน", bookingBody(1, future(2).AddDate(0, 0, 31), 60, 5), 422, "BOOKING_TOO_FAR_AHEAD"},
		// future(12) = 12:00 UTC = 19:00 ไทย นาน 90 นาที → จบ 20:30 เลยเวลาทำการ
		{"จบเลย 20:00 เวลาไทย", bookingBody(1, future(12), 90, 5), 422, "OUTSIDE_BUSINESS_HOURS"},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			expectStatus(t, s.do(t, "POST", "/api/v1/bookings", somchai, tc.body), tc.status, tc.code)
		})
	}
	if len(s.bookings.bookings) != 0 {
		t.Errorf("กรณีผิดทั้งหมดต้องไม่บันทึก แต่มี %d รายการ", len(s.bookings.bookings))
	}
}

func TestCancelBooking(t *testing.T) {
	s := newServer(t)
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings", somchai, bookingBody(1, future(2), 60, 5)), 201, "")
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings", somchai, bookingBody(1, future(5), 60, 5)), 201, "")

	expectStatus(t, s.do(t, "POST", "/api/v1/bookings/1/cancel", suda, nil), 403, "FORBIDDEN")

	r := s.do(t, "POST", "/api/v1/bookings/1/cancel", somchai, nil)
	if r.status != 204 || r.body != nil {
		t.Fatalf("ยกเลิกสำเร็จต้องได้ 204 ไม่มี body แต่ได้ %d %v", r.status, r.body)
	}
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings/1/cancel", somchai, nil), 409, "BOOKING_ALREADY_CANCELLED")

	// admin ยกเลิกของคนอื่นได้ และบันทึกว่าใครยกเลิก
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings/2/cancel", admin, nil), 204, "")
	if by := s.bookings.bookings[1].CancelledBy; by == nil || *by != 5 {
		t.Errorf("ต้องบันทึกว่า admin (5) เป็นคนยกเลิก แต่ได้ %v", by)
	}

	expectStatus(t, s.do(t, "POST", "/api/v1/bookings/99/cancel", somchai, nil), 404, "BOOKING_NOT_FOUND")
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings/abc/cancel", somchai, nil), 400, "VALIDATION_ERROR")
}

func TestCancelStartedBooking(t *testing.T) {
	s := newServer(t)
	// ใส่การจองที่เริ่มไปแล้วตรง ๆ (สร้างผ่าน API ไม่ได้เพราะห้ามจองย้อนหลัง)
	s.bookings.bookings = append(s.bookings.bookings, domain.Booking{
		ID: 1, RoomID: 1, UserID: 1, Title: "เริ่มแล้ว", Attendees: 2, Status: domain.BookingStatusActive,
		StartTime: time.Now().Add(-10 * time.Minute), EndTime: time.Now().Add(50 * time.Minute),
	})

	expectStatus(t, s.do(t, "POST", "/api/v1/bookings/1/cancel", somchai, nil), 422, "BOOKING_ALREADY_STARTED")
}

func TestMyBookings(t *testing.T) {
	s := newServer(t)
	for hour := 1; hour <= 3; hour++ {
		expectStatus(t, s.do(t, "POST", "/api/v1/bookings", somchai, bookingBody(1, future(hour*2), 60, 5)), 201, "")
	}
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings", suda, bookingBody(2, future(2), 60, 5)), 201, "")

	// ไม่ส่งอะไร → หน้า 1 หน้าละ 20 · เห็นแค่ของตัวเอง เรียงตามเวลาเริ่ม
	r := s.do(t, "GET", "/api/v1/bookings/me", somchai, nil)
	expectStatus(t, r, 200, "")
	meta := r.body["meta"].(map[string]any)
	if meta["page"] != float64(1) || meta["page_size"] != float64(20) || meta["total"] != float64(3) || len(r.list()) != 3 {
		t.Fatalf("meta/จำนวนไม่ตรง: meta=%v len=%d", meta, len(r.list()))
	}
	if first := r.list()[0].(map[string]any); first["start_time"] != future(2).Format(time.RFC3339) {
		t.Errorf("ต้องเรียงตามเวลาเริ่ม แต่รายการแรกคือ %v", first["start_time"])
	}

	// แบ่งหน้า: หน้าละ 2 หน้าที่ 2 → เหลือ 1 รายการ แต่ total ยังเป็น 3
	r = s.do(t, "GET", "/api/v1/bookings/me?page=2&page_size=2", somchai, nil)
	if len(r.list()) != 1 || r.body["meta"].(map[string]any)["total"] != float64(3) {
		t.Fatalf("หน้า 2 ต้องมี 1 รายการ total 3 แต่ได้ %v", r.body)
	}

	// กรองช่วงเวลา: ตั้งแต่การจองที่ 2 เป็นต้นไป
	from := url.QueryEscape(future(4).Format(time.RFC3339))
	r = s.do(t, "GET", "/api/v1/bookings/me?from="+from, somchai, nil)
	if len(r.list()) != 2 {
		t.Fatalf("กรอง from ต้องเหลือ 2 รายการ แต่ได้ %d", len(r.list()))
	}

	// ไม่มีการจองเลย → data: [] ไม่ใช่ null
	r = s.do(t, "GET", "/api/v1/bookings/me", admin, nil)
	if r.list() == nil {
		t.Errorf("ไม่มีการจองต้องได้ data: [] แต่ได้ %v", r.body)
	}

	expectStatus(t, s.do(t, "GET", "/api/v1/bookings/me?from=yesterday", somchai, nil), 400, "VALIDATION_ERROR")
	expectStatus(t, s.do(t, "GET", "/api/v1/bookings/me?page=abc", somchai, nil), 400, "VALIDATION_ERROR")
	expectStatus(t, s.do(t, "GET", "/api/v1/bookings/me?page_size=1.5", somchai, nil), 400, "VALIDATION_ERROR")
	to := url.QueryEscape(future(1).Format(time.RFC3339))
	expectStatus(t, s.do(t, "GET", fmt.Sprintf("/api/v1/bookings/me?from=%s&to=%s", from, to), somchai, nil), 400, "VALIDATION_ERROR")
}

func TestSchedule(t *testing.T) {
	s := newServer(t)
	day := future(0)
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings", somchai, bookingBody(1, future(2), 60, 5)), 201, "")
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings", somchai, bookingBody(1, future(4), 60, 5)), 201, "")
	expectStatus(t, s.do(t, "POST", "/api/v1/bookings/2/cancel", somchai, nil), 204, "")

	path := "/api/v1/bookings?" + url.Values{
		"from": {day.Format(time.RFC3339)},
		"to":   {day.Add(24 * time.Hour).Format(time.RFC3339)},
	}.Encode()
	r := s.do(t, "GET", path, suda, nil)
	expectStatus(t, r, 200, "")

	// เห็นเฉพาะการจองที่ active และไม่มีหัวข้อ/คนจอง (เป็นข้อมูลของคนอื่น)
	if len(r.list()) != 1 {
		t.Fatalf("ต้องเห็น 1 รายการ (อีกรายการถูกยกเลิก) แต่ได้ %d", len(r.list()))
	}
	item := r.list()[0].(map[string]any)
	if _, hasTitle := item["title"]; hasTitle {
		t.Error("ตารางต้องไม่ส่งหัวข้อการประชุมของคนอื่น")
	}
	if _, hasUser := item["user_id"]; hasUser {
		t.Error("ตารางต้องไม่ส่งว่าใครจอง")
	}

	expectStatus(t, s.do(t, "GET", "/api/v1/bookings", suda, nil), 400, "VALIDATION_ERROR")
	tooLong := "/api/v1/bookings?" + url.Values{
		"from": {day.Format(time.RFC3339)},
		"to":   {day.Add(8 * 24 * time.Hour).Format(time.RFC3339)},
	}.Encode()
	expectStatus(t, s.do(t, "GET", tooLong, suda, nil), 400, "VALIDATION_ERROR")
}

// error ที่ไม่ได้คาดไว้ (เช่น ฐานข้อมูลล่ม) ต้องไม่หลุดรายละเอียดภายในออกไป
func TestUnexpectedErrorIsHidden(t *testing.T) {
	app := fiber.New(fiber.Config{ErrorHandler: handler.ErrorHandler})
	app.Get("/boom", func(c fiber.Ctx) error {
		return fmt.Errorf("pq: password authentication failed for user %q", "postgres")
	})

	res, err := app.Test(httptest.NewRequest(http.MethodGet, "/boom", nil))
	if err != nil {
		t.Fatal(err)
	}
	defer res.Body.Close()
	raw, _ := io.ReadAll(res.Body)

	if res.StatusCode != 500 || !strings.Contains(string(raw), "INTERNAL_SERVER_ERROR") {
		t.Fatalf("ต้องได้ 500 INTERNAL_SERVER_ERROR แต่ได้ %d %s", res.StatusCode, raw)
	}
	if strings.Contains(string(raw), "password") {
		t.Errorf("ต้องไม่ส่งรายละเอียด error ภายในให้ผู้ใช้: %s", raw)
	}
}
