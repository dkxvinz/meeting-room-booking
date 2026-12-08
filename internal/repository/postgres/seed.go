package postgres

import (
	"context"
	"fmt"

	"github.com/kalab/meeting-room-booking/internal/domain"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

// Seed ใส่ข้อมูลตั้งต้น (user + ห้อง) รันซ้ำได้: ชน unique แล้วข้าม
func Seed(ctx context.Context, db *gorm.DB) error {
	//ส่วน 1: ข้อมูล user
	users := []UserModel{
		{Name: "Somchai", Email: "somchai@example.com", Role: string(domain.RoleEmployee)},
		{Name: "Suda", Email: "suda@example.com", Role: string(domain.RoleEmployee)},
		{Name: "Weenai", Email: "weenai@example.com", Role: string(domain.RoleEmployee)},
		{Name: "Suchat", Email: "suchat@example.com", Role: string(domain.RoleEmployee)},
		{Name: "Admin1", Email: "admin1@example.com", Role: string(domain.RoleAdmin)},
		{Name: "Admin2", Email: "admin2@example.com", Role: string(domain.RoleAdmin)},
	}

	// ส่วน 2: ข้อมูลห้อง
	rooms := []RoomModel{
		{Building: "A", Name: "Meeting 1", Floor: "3", Capacity: 20, Status: string(domain.RoomStatusActive)},
		{Building: "B", Name: "Meeting 2", Floor: "3", Capacity: 20, Status: string(domain.RoomStatusActive)},
		{Building: "C", Name: "Meeting 3", Floor: "2", Capacity: 10, Status: string(domain.RoomStatusActive)},   // ห้องเล็ก
		{Building: "D", Name: "Meeting 4", Floor: "2", Capacity: 50, Status: string(domain.RoomStatusInactive)}, // ห้องปิด
		{Building: "E", Name: "Meeting 1", Floor: "1", Capacity: 20, Status: string(domain.RoomStatusActive)},   // ชื่อซ้ำ คนละตึก
	}

	// ส่วน 3: INSERT ... ON CONFLICT DO NOTHING
	if err := db.WithContext(ctx).Clauses(clause.OnConflict{DoNothing: true}).Create(&users).Error; err != nil {
		return fmt.Errorf("seed users: %w", err)
	}
	if err := db.WithContext(ctx).Clauses(clause.OnConflict{DoNothing: true}).Create(&rooms).Error; err != nil {
		return fmt.Errorf("seed rooms: %w", err)
	}
	return nil
}
