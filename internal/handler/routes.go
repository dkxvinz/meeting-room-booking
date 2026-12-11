package handler

import (
	"github.com/gofiber/fiber/v3"
	"github.com/kalab/meeting-room-booking/internal/repository"
	"github.com/kalab/meeting-room-booking/internal/service"
)

// NewApp ประกอบชั้น repository → service → handler แล้วผูก route ทั้งหมด
// แยกออกจาก main.go เพื่อให้ test ใช้ route และลำดับ middleware ชุดเดียวกับของจริง
// (test ส่ง repository ปลอมเข้ามาแทนฐานข้อมูล)
func NewApp(users repository.UserRepository, rooms repository.RoomRepository, bookings repository.BookingRepository) *fiber.App {
	app := fiber.New(fiber.Config{ErrorHandler: ErrorHandler})

	// ใช้เช็กว่า server ทำงานอยู่
	app.Get("/health", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	})

	userHandler := NewUserHandler(service.NewUserService(users))
	api := app.Group("/api/v1")
	// ต้องอยู่ก่อน Auth: หน้าเว็บต้องได้รายชื่อก่อน ผู้ใช้ถึงจะเลือกตัวเอง (และได้ X-User-ID) ได้
	api.Get("/users", userHandler.List)

	// ทุก API หลังบรรทัดนี้ต้องมี X-User-ID
	app.Use(Auth(users))
	app.Get("/me", Me)

	roomHandler := NewRoomHandler(service.NewRoomService(rooms))
	api.Get("/rooms", roomHandler.List)
	api.Get("/rooms/available", roomHandler.FindAvailable)
	api.Post("/rooms", roomHandler.Create)
	api.Post("/rooms/:id/deactivate", roomHandler.Deactivate)
	api.Patch("/rooms/:id", roomHandler.Update)

	bookingHandler := NewBookingHandler(service.NewBookingService(bookings, rooms))
	api.Post("/bookings", bookingHandler.Create)
	api.Get("/bookings", bookingHandler.ListSchedule)
	api.Get("/bookings/me", bookingHandler.ListMine)
	api.Post("/bookings/:id/cancel", bookingHandler.Cancel)

	return app
}
