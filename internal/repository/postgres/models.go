package postgres

import "time"

// ตาราง users
type UserModel struct {
	ID        uint      `gorm:"primaryKey"`
	Name      string    `gorm:"type:varchar(100);not null"`
	Email     string    `gorm:"type:varchar(200);not null;uniqueIndex:uq_users_email"`
	Role      string    `gorm:"type:varchar(20);not null;check:chk_users_role,role IN ('employee','admin')"`
	CreatedAt time.Time `gorm:"not null"`
}

func (UserModel) TableName() string {
	return "users"
}

type RoomModel struct {
	ID        uint      `gorm:"primaryKey" `
	Name      string    `gorm:"type:varchar(100);not null;uniqueIndex:uq_rooms_building_name,priority:2"`
	Building  string    `gorm:"type:varchar(100);not null;uniqueIndex:uq_rooms_building_name,priority:1"`
	Floor     string    `gorm:"type:varchar(10);not null" `
	Capacity  int       `gorm:"type:integer;not null;check:chk_rooms_capacity,capacity > 0"`
	Status    string    `gorm:"type:varchar(20);not null;default:active;check:chk_rooms_status,status IN ('active','inactive')"`
	CreatedAt time.Time `gorm:"not null"`
	UpdatedAt time.Time `gorm:"not null"`
}

func (RoomModel) TableName() string {
	return "rooms"
}

type BookingModel struct {
	ID          uint      `gorm:"primaryKey"`
	RoomID      uint      `gorm:"not null;index:idx_bookings_room_time,priority:1"`
	UserID      uint      `gorm:"not null;index:idx_bookings_user_start,priority:1"`
	Title       string    `gorm:"type:varchar(200);not null"`
	Attendees   int       `gorm:"type:integer;not null;check:chk_bookings_attendees,attendees> 0"`
	StartTime   time.Time `gorm:"not null;index:idx_bookings_room_time,priority:2;index:idx_bookings_user_start,priority:2"`
	EndTime     time.Time `gorm:"not null;index:idx_bookings_room_time,priority:3;check:chk_bookings_time,end_time > start_time"`
	Status      string    `gorm:"type:varchar(20);not null;default:active;check:chk_bookings_status,status IN ('active','cancelled')"`
	CancelledAt *time.Time
	CancelledBy *uint
	CreatedAt   time.Time `gorm:"not null"`
	UpdatedAt   time.Time `gorm:"not null"`

	// ช่องความสัมพันธ์: มีไว้ให้ AutoMigrate สร้าง FOREIGN KEY เท่านั้น
	Room      RoomModel  `gorm:"foreignKey:RoomID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
	User      UserModel  `gorm:"foreignKey:UserID;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
	Canceller *UserModel `gorm:"foreignKey:CancelledBy;constraint:OnUpdate:CASCADE,OnDelete:RESTRICT"`
}

func (BookingModel) TableName() string {
	return "bookings"
}
