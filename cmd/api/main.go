package main

import (
	"context"
	"log"

	"github.com/joho/godotenv"
	"github.com/kalab/meeting-room-booking/internal/config"
	"github.com/kalab/meeting-room-booking/internal/handler"
	"github.com/kalab/meeting-room-booking/internal/repository/postgres"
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

	// route ทั้งหมดอยู่ใน handler.NewApp (internal/handler/routes.go) test จะได้ใช้ชุดเดียวกัน
	app := handler.NewApp(postgres.NewUserRepo(db), postgres.NewRoomRepo(db), postgres.NewBookingRepo(db))

	log.Fatal(app.Listen(":8080"))
}
