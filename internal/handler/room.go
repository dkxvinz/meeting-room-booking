package handler

import (
	"strconv"
	"time"

	"github.com/gofiber/fiber/v3"
	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/service"
)

// RoomHandler รับ request เกี่ยวกับห้อง
type RoomHandler struct {
	rooms *service.RoomService
}

func NewRoomHandler(rooms *service.RoomService) *RoomHandler {
	return &RoomHandler{rooms: rooms}
}

// roomResponse คือหน้าตา JSON ของห้องที่ส่งให้ผู้ใช้
type roomResponse struct {
	ID       uint              `json:"id"`
	Name     string            `json:"name"`
	Building string            `json:"building"`
	Floor    string            `json:"floor"`
	Capacity int               `json:"capacity"`
	Status   domain.RoomStatus `json:"status"`
}

// createRoomRequest คือ JSON ที่ผู้ใช้ส่งมาตอนเพิ่มห้อง
type createRoomRequest struct {
	Name     string            `json:"name"`
	Building string            `json:"building"`
	Floor    string            `json:"floor"`
	Capacity int               `json:"capacity"`
	Status   domain.RoomStatus `json:"status"`
}

func toRoomResponse(r domain.Room) roomResponse {
	return roomResponse{
		ID:       r.ID,
		Name:     r.Name,
		Building: r.Building,
		Floor:    r.Floor,
		Capacity: r.Capacity,
		Status:   r.Status,
	}
}

func toRoomResponses(rooms []domain.Room) []roomResponse {
	res := make([]roomResponse, 0, len(rooms))
	for _, r := range rooms {
		res = append(res, toRoomResponse(r))
	}
	return res
}

// List ตอบ GET /rooms
func (h *RoomHandler) List(c fiber.Ctx) error {
	rooms, err := h.rooms.List(c.Context())
	if err != nil {
		return err
	}
	return c.JSON(fiber.Map{"data": toRoomResponses(rooms)})
}

// FindAvailable ตอบ GET /rooms/available?start=...&end=...&attendees=...
func (h *RoomHandler) FindAvailable(c fiber.Ctx) error {
	// 1. อ่านค่าจาก URL
	start, err := time.Parse(time.RFC3339, c.Query("start"))
	if err != nil {
		return domain.ErrValidation.WithMessage("start ต้องเป็นเวลา เช่น 2026-12-20T03:00:00Z")
	}
	end, err := time.Parse(time.RFC3339, c.Query("end"))
	if err != nil {
		return domain.ErrValidation.WithMessage("end ต้องเป็นเวลา เช่น 2026-12-20T04:00:00Z")
	}
	attendees, err := strconv.ParseInt(c.Query("attendees"), 10, 32)
	if err != nil {
		return domain.ErrValidation.WithMessage("attendees ต้องเป็นตัวเลข")
	}

	// 2. เรียก service
	rooms, err := h.rooms.FindAvailable(c.Context(), start, end, int(attendees))
	if err != nil {
		return err
	}

	// 3. ตอบ JSON
	return c.JSON(fiber.Map{"data": toRoomResponses(rooms)})
}

// Deactivate ตอบ POST /rooms/:id/deactivate
func (h *RoomHandler) Deactivate(c fiber.Ctx) error {
	// 1. อ่านเลขห้องจาก URL
	id, err := strconv.ParseUint(c.Params("id"), 10, 32)
	if err != nil {
		return domain.ErrValidation.WithMessage("id ต้องเป็นตัวเลข")
	}

	// 2. เรียก service
	room, err := h.rooms.Deactivate(c.Context(), currentUser(c), uint(id))
	if err != nil {
		return err
	}

	// 3. ตอบ JSON
	return c.JSON(fiber.Map{"data": toRoomResponse(*room)})
}

// Create ตอบ POST /rooms
func (h *RoomHandler) Create(c fiber.Ctx) error {
	// 1. อ่าน JSON จาก body
	var req createRoomRequest
	if err := c.Bind().Body(&req); err != nil {
		return domain.ErrValidation.WithMessage("JSON ไม่ถูกต้อง")
	}

	// 2. เรียก service
	room := domain.Room{
		Name:     req.Name,
		Building: req.Building,
		Floor:    req.Floor,
		Capacity: req.Capacity,
		Status:   req.Status,
	}
	if err := h.rooms.Create(c.Context(), currentUser(c), &room); err != nil {
		return err
	}

	// 3. ตอบ 201 = สร้างสำเร็จ
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": toRoomResponse(room)})
}

// updateRoomRequest คือ JSON ที่ผู้ใช้ส่งมาตอนแก้ไขห้อง
type updateRoomRequest struct {
	Name     *string            `json:"name"`
	Building *string            `json:"building"`
	Floor    *string            `json:"floor"`
	Capacity *int               `json:"capacity"`
	Status   *domain.RoomStatus `json:"status"`
}

// Update ตอบ PATCH /rooms/:id
func (h *RoomHandler) Update(c fiber.Ctx) error {
	// 1. อ่านเลขห้องจาก URL (เหมือน Deactivate)
	id, err := strconv.ParseUint(c.Params("id"), 10, 32)
	if err != nil {
		return domain.ErrValidation.WithMessage("id ต้องเป็นตัวเลข")
	}

	// 2. อ่าน JSON จาก body (เหมือน Create)
	var req updateRoomRequest
	if err := c.Bind().Body(&req); err != nil {
		return domain.ErrValidation.WithMessage("JSON ไม่ถูกต้อง")
	}

	// 3. เรียก service
	room, err := h.rooms.Update(c.Context(), currentUser(c), uint(id), domain.RoomUpdate(req))
	if err != nil {
		return err
	}

	// 4. ตอบ JSON
	return c.JSON(fiber.Map{"data": toRoomResponse(*room)})
}
