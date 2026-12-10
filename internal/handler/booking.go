package handler

import (
	"strconv"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/service"
)

// BookingHandler รับ request เกี่ยวกับการจอง
type BookingHandler struct {
	bookings *service.BookingService
}

func NewBookingHandler(bookings *service.BookingService) *BookingHandler {
	return &BookingHandler{bookings: bookings}
}

// bookingResponse คือหน้าตา JSON ของการจองที่ส่งให้ผู้ใช้
type bookingResponse struct {
	ID        uint                 `json:"id"`
	RoomID    uint                 `json:"room_id"`
	UserID    uint                 `json:"user_id"`
	Title     string               `json:"title"`
	Attendees int                  `json:"attendees"`
	StartTime time.Time            `json:"start_time"`
	EndTime   time.Time            `json:"end_time"`
	Status    domain.BookingStatus `json:"status"`
}

func toBookingResponse(b domain.Booking) bookingResponse {
	return bookingResponse{
		ID:        b.ID,
		RoomID:    b.RoomID,
		UserID:    b.UserID,
		Title:     b.Title,
		Attendees: b.Attendees,
		StartTime: b.StartTime.UTC(),
		EndTime:   b.EndTime.UTC(),
		Status:    b.Status,
	}
}

// createBookingRequest คือ JSON ที่ผู้ใช้ส่งมาตอนจอง
type createBookingRequest struct {
	RoomID    uint      `json:"room_id"`
	Title     string    `json:"title"`
	Attendees int       `json:"attendees"`
	StartTime time.Time `json:"start_time"`
	EndTime   time.Time `json:"end_time"`
}

// Create ตอบ POST /bookings
func (h *BookingHandler) Create(c fiber.Ctx) error {
	// 1. อ่าน JSON จาก body
	var req createBookingRequest
	if err := c.Bind().Body(&req); err != nil {
		return domain.ErrValidation.WithMessage("JSON ไม่ถูกต้อง")
	}

	// 2. เรียก service
	booking := domain.Booking{
		RoomID:    req.RoomID,
		UserID:    currentUser(c).ID, // เจ้าของคือคนที่เรียก API
		Title:     req.Title,
		Attendees: req.Attendees,
		StartTime: req.StartTime,
		EndTime:   req.EndTime,
	}
	if err := h.bookings.Create(c.Context(), &booking); err != nil {
		return err
	}

	// 3. ตอบ 201 = สร้างสำเร็จ
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": toBookingResponse(booking)})
}

// Cancel ตอบ POST /bookings/:id/cancel
func (h *BookingHandler) Cancel(c fiber.Ctx) error {
	// 1. อ่านเลขการจองจาก URL
	id, err := strconv.ParseUint(c.Params("id"), 10, 32)
	if err != nil {
		return domain.ErrValidation.WithMessage("id ต้องเป็นตัวเลข")
	}

	// 2. เรียก service
	if err := h.bookings.Cancel(c.Context(), currentUser(c), uint(id)); err != nil {
		return err
	}

	// 3. ตอบ 204 = สำเร็จ ไม่มีข้อมูลส่งกลับ
	return c.SendStatus(fiber.StatusNoContent)
}

// ListMine ตอบ GET /bookings/me?from=&to=&page=&page_size=
func (h *BookingHandler) ListMine(c fiber.Ctx) error {
	// 1. อ่านค่าจาก URL (ไม่ส่งมาก็ได้)
	var filter domain.BookingFilter
	var err error
	if filter.From, err = queryTime(c, "from"); err != nil {
		return err
	}
	if filter.To, err = queryTime(c, "to"); err != nil {
		return err
	}
	if filter.Page, err = queryInt(c, "page"); err != nil {
		return err
	}
	if filter.PageSize, err = queryInt(c, "page_size"); err != nil {
		return err
	}

	// 2. เรียก service
	bookings, total, err := h.bookings.ListMine(c.Context(), currentUser(c).ID, &filter)
	if err != nil {
		return err
	}

	// 3. ตอบ JSON พร้อมข้อมูลหน้า
	data := make([]bookingResponse, 0, len(bookings))
	for _, b := range bookings {
		data = append(data, toBookingResponse(b))
	}
	return c.JSON(fiber.Map{
		"data": data,
		"meta": fiber.Map{"page": filter.Page, "page_size": filter.PageSize, "total": total},
	})
}

// queryTime อ่านเวลาจาก URL คืน nil ถ้าไม่ได้ส่งมา
func queryTime(c fiber.Ctx, name string) (*time.Time, error) {
	if c.Query(name) == "" {
		return nil, nil
	}
	t, err := time.Parse(time.RFC3339, c.Query(name))
	if err != nil {
		return nil, domain.ErrValidation.WithMessage(name + " ต้องเป็นเวลา เช่น 2026-12-20T03:00:00Z")
	}
	return &t, nil
}

// queryInt อ่านตัวเลขจาก URL คืน 0 ถ้าไม่ได้ส่งมา
func queryInt(c fiber.Ctx, name string) (int, error) {
	if c.Query(name) == "" {
		return 0, nil
	}
	n, err := strconv.ParseInt(c.Query(name), 10, 32)
	if err != nil {
		return 0, domain.ErrValidation.WithMessage(name + " ต้องเป็นตัวเลข")
	}
	return int(n), nil
}

// scheduleResponse คือการจองที่แสดงในตารางรายวัน ไม่มีหัวข้อและคนจอง
type scheduleResponse struct {
	ID        uint      `json:"id"`
	RoomID    uint      `json:"room_id"`
	StartTime time.Time `json:"start_time"`
	EndTime   time.Time `json:"end_time"`
}

// ListSchedule ตอบ GET /bookings?from=...&to=...
func (h *BookingHandler) ListSchedule(c fiber.Ctx) error {
	from, err := queryTime(c, "from")
	if err != nil {
		return err
	}
	to, err := queryTime(c, "to")
	if err != nil {
		return err
	}
	if from == nil || to == nil {
		return domain.ErrValidation.WithMessage("ต้องส่ง from และ to")
	}

	bookings, err := h.bookings.ListSchedule(c.Context(), *from, *to)
	if err != nil {
		return err
	}

	res := make([]scheduleResponse, 0, len(bookings))
	for _, b := range bookings {
		res = append(res, scheduleResponse{ID: b.ID, RoomID: b.RoomID, StartTime: b.StartTime, EndTime: b.EndTime})
	}
	return c.JSON(fiber.Map{"data": res})
}
