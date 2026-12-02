// ไฟล์นี้เป็นส่วนหนึ่งของกลุ่มโค้ดชื่อ domain user
package domain

// เครื่องมือเรื่องวันเวลาของ Go มาใช้ (time.Time ต้องใช้กับ CreatedAt)
import "time"

// กำหนดว่า role
type Role string

// ค่าต้องตรงกับ CHECK constraint chk_users_role ในฐานข้อมูล  /ใช้ตรวจสิทธิ์ใน service
const (
	RoleEmployee Role = "employee"
	RoleAdmin    Role = "admin"
)

type User struct {
	ID        uint
	Name      string
	Email     string
	Role      Role
	CreatedAt time.Time
}

// เช็ค แอดมิน
func (u User) IsAdmin() bool {
	return u.Role == RoleAdmin
}
