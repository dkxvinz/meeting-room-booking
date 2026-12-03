package domain

import "time"

type BookingStatus string

const (
	BookingStatusActive    BookingStatus = "active"
	BookingStatusCancelled BookingStatus = "cancelled"
)

type Booking struct {
	ID          uint
	RoomID      uint
	UserID      uint // เจ้าของการจอง ใช้ตรวจสิทธิ์ยกเลิก
	Title       string
	Attendees   int
	StartTime   time.Time
	EndTime     time.Time
	Status      BookingStatus
	CancelledAt *time.Time // nil = ยังไม่ถูกยกเลิก (NULL ใน DB)
	CancelledBy *uint      // nil = ยังไม่ถูกยกเลิก (NULL ใน DB)
	CreatedAt   time.Time
	UpdatedAt   time.Time
}

// IsBookingActive บอกว่าการจองยังไม่ถูกยกเลิก
func (b Booking) IsBookingActive() bool {
	return b.Status == BookingStatusActive
}

// BookingFilter คือเงื่อนไขค้นหารายการจองของผู้ใช้
type BookingFilter struct {
	From     *time.Time //nil = ไม่กรองวันเริ่ม
	To       *time.Time // nil = ไม่กรองวันสิ้นสุด
	Page     int
	PageSize int
}
