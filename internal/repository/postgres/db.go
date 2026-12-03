package postgres

import (
	"context"
	"fmt"

	"gorm.io/driver/postgres"
	"gorm.io/gorm"
)

// Connect เปิดการเชื่อมต่อ PostgreSQL จาก DSN
func Connect(dsn string) (*gorm.DB, error) {
	db, err := gorm.Open(postgres.Open(dsn), &gorm.Config{
		TranslateError: true, // แปลง error ของ Postgres เป็น error กลางของ gorm เช่น gorm.ErrDuplicatedKey
	})
	if err != nil {
		return nil, fmt.Errorf("connect database: %w", err)
	}
	return db, nil
}

// Migrate สร้าง/อัปเดตตารางตาม model (ตารางที่ถูกอ้างถึงต้องมาก่อน)
func Migrate(ctx context.Context, db *gorm.DB) error {
	if err := db.WithContext(ctx).AutoMigrate(&UserModel{}, &RoomModel{}, &BookingModel{}); err != nil {
		return fmt.Errorf("auto migrate: %w", err)
	}
	return nil
}
