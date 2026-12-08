package domain

import "time"

// RoomStatus คือสถานะของห้อง
// ค่าต้องตรงกับ CHECK constraint chk_rooms_status ในฐานข้อมูล
type RoomStatus string

const (
	RoomStatusActive   RoomStatus = "active"
	RoomStatusInactive RoomStatus = "inactive"
)

type Room struct {
	ID        uint
	Name      string
	Building  string
	Floor     string
	Capacity  int
	Status    RoomStatus //ช่อง Status ต้องเป็น type RoomStatus ไม่ใช่ string
	CreatedAt time.Time
	UpdatedAt time.Time
}

// IsActive บอกว่าห้องเปิดให้จองหรือไม่
func (r Room) IsActive() bool {
	return r.Status == RoomStatusActive
}

// RoomUpdate คือข้อมูลห้องที่ต้องการแก้ ช่องที่เป็น nil = ไม่แก้
type RoomUpdate struct {
	Name     *string
	Building *string
	Floor    *string
	Capacity *int
	Status   *RoomStatus
}
