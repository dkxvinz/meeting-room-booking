// repository ซึ่งเป็นตัวกลางที่ service จะ import มาใช้
package repository

import (
	"context"
	"time"

	"github.com/kalab/meeting-room-booking/internal/domain"
)

// UserRepository เข้าถึงข้อมูลผู้ใช้
type UserRepository interface {
	//หาผู้ใช้จากId	ข้อมูลที่ส่งไป			ข้อมูลที่ได้กลับมา  ถ้าไม่เจอคืน ErrUserNotFound
	FindByID(ctx context.Context, id uint) (*domain.User, error)
	List(ctx context.Context) ([]domain.User, error)
}

// RoomRepository เข้าถึงข้อมูลห้องประชุม
type RoomRepository interface {
	Create(ctx context.Context, room *domain.Room) error
	Update(ctx context.Context, room *domain.Room) error
	FindByID(ctx context.Context, id uint) (*domain.Room, error)
	List(ctx context.Context) ([]domain.Room, error)
	FindAvailable(ctx context.Context, start, end time.Time, attendees int) ([]domain.Room, error)
	//[]แปลว่าคืนค่าเป็นรายการหลายห้อง
}

// BookingRepository เข้าถึงข้อมูลการจอง
type BookingRepository interface {
	// CreateIfAvailable บันทึกการจองถ้าห้องว่าง (ทำใน transaction + lock ห้อง)
	CreateIfAvailable(ctx context.Context, booking *domain.Booking) error
	FindByID(ctx context.Context, id uint) (*domain.Booking, error)
	ListByUser(ctx context.Context, userID uint, filter domain.BookingFilter) ([]domain.Booking, int64, error)
	Cancel(ctx context.Context, id uint, cancelledBy uint, now time.Time) (bool, error)
	ListActive(ctx context.Context, from, to time.Time) ([]domain.Booking, error)
}
