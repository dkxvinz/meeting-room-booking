package main

import (
	"context"
	"log"

	"github.com/gofiber/fiber/v3"
	"github.com/joho/godotenv"
	"github.com/kalab/meeting-room-booking/internal/config"
	"github.com/kalab/meeting-room-booking/internal/handler"
	"github.com/kalab/meeting-room-booking/internal/repository/postgres"
	"github.com/kalab/meeting-room-booking/internal/service"
)

func main() {
	//ตั้งใจไม่สนใจ error เพราะถ้าไม่มี .env ก็ยังรันต่อได้
	_ = godotenv.Load()
	cfg, err := config.Load()
	if err != nil {
		log.Fatalf("load config: %v", err)
	}

	db, err := postgres.Connect(cfg.DSN())
	if err != nil {
		log.Fatalf("%v", err)
	}

	ctx := context.Background()
	if err := postgres.Migrate(ctx, db); err != nil {
		log.Fatalf("%v", err)
	}
	if err := postgres.Seed(ctx, db); err != nil {
		log.Fatalf("%v", err)
	}

	log.Println("migration and seed completed")

	app := fiber.New(fiber.Config{ErrorHandler: handler.ErrorHandler})

	// ใช้เช็กว่า server ทำงานอยู่
	app.Get("/health", func(c fiber.Ctx) error {
		return c.JSON(fiber.Map{"status": "ok"})
	})

	// ทุก API หลังบรรทัดนี้ต้องมี X-User-ID
	app.Use(handler.Auth(postgres.NewUserRepo(db)))
	app.Get("/me", handler.Me)

	userRepo := postgres.NewUserRepo(db)
	userHandler := handler.NewUserHandler(service.NewUserService(userRepo))

	// ประกอบชั้น: repository → service → handler
	roomRepo := postgres.NewRoomRepo(db)
	roomHandler := handler.NewRoomHandler(service.NewRoomService(roomRepo))

	api := app.Group("/api/v1")
	api.Get("/users", userHandler.List)
	api.Get("/rooms", roomHandler.List)
	api.Get("/rooms/available", roomHandler.FindAvailable)

	api.Post("/rooms", roomHandler.Create)
	api.Post("/rooms/:id/deactivate", roomHandler.Deactivate)

	api.Patch("/rooms/:id", roomHandler.Update)

	bookingHandler := handler.NewBookingHandler(service.NewBookingService(postgres.NewBookingRepo(db), roomRepo))
	api.Post("/bookings", bookingHandler.Create)

	api.Get("/bookings", bookingHandler.ListSchedule)
	api.Get("/bookings/me", bookingHandler.ListSchedule)
	api.Post("/bookings/:id/cancel", bookingHandler.Cancel)

	log.Fatal(app.Listen(":8080"))
}
