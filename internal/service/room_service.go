package service

import (
	"context"
	"strings"
	"time"
	"unicode/utf8"

	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/repository"
)

// RoomService รวมกฎของห้องประชุม
type RoomService struct {
	rooms repository.RoomRepository
}

func NewRoomService(rooms repository.RoomRepository) *RoomService {
	return &RoomService{rooms: rooms}
}

// Create เพิ่มห้องใหม่ ทำได้เฉพาะ admin
func (s *RoomService) Create(ctx context.Context, user domain.User, room *domain.Room) error {
	// 1. ต้องเป็น admin
	if !user.IsAdmin() {
		return domain.ErrForbidden
	}

	// 2. ไม่ส่งสถานะมา ให้เป็นห้องที่เปิดใช้งาน
	if room.Status == "" {
		room.Status = domain.RoomStatusActive
	}

	// 3. ตรวจข้อมูลห้อง
	if err := validateRoom(room); err != nil {
		return err
	}

	// 4. บันทึก
	return s.rooms.Create(ctx, room)
}

// validateRoom ตรวจข้อมูลห้อง ใช้ร่วมกันทั้ง Create และ Update
func validateRoom(room *domain.Room) error {
	// ตัดช่องว่างหัวท้าย กันชื่อที่มีแต่ช่องว่าง
	room.Name = strings.TrimSpace(room.Name)
	room.Building = strings.TrimSpace(room.Building)
	room.Floor = strings.TrimSpace(room.Floor)

	if room.Name == "" || room.Building == "" || room.Floor == "" {
		return domain.ErrValidation.WithMessage("ต้องระบุชื่อห้อง อาคาร และชั้น")
	} //ErrValidation ข้อมูลไม่ถูกต้อง
	if utf8.RuneCountInString(room.Name) > 100 || utf8.RuneCountInString(room.Building) > 100 {
		return domain.ErrValidation.WithMessage("ชื่อห้องหรืออาคารยาวเกิน 100 ตัวอักษร")
	}
	if utf8.RuneCountInString(room.Floor) > 10 {
		return domain.ErrValidation.WithMessage("ชั้นยาวเกิน 10 ตัวอักษร")
	}
	if room.Capacity < 1 || room.Capacity > 1000 {
		return domain.ErrValidation.WithMessage("ความจุต้องอยู่ระหว่าง 1 ถึง 1000")
	}
	if room.Status != domain.RoomStatusActive && room.Status != domain.RoomStatusInactive {
		return domain.ErrValidation.WithMessage("สถานะต้องเป็น active หรือ inactive")
	}
	return nil
}

// Update แก้ไขห้องเฉพาะช่องที่ส่งมา ทำได้เฉพาะ admin
func (s *RoomService) Update(ctx context.Context, user domain.User, id uint, changes domain.RoomUpdate) (*domain.Room, error) {
	// 1. ต้องเป็น admin
	if !user.IsAdmin() {
		return nil, domain.ErrForbidden
	}

	// 2. หาห้องเดิม
	room, err := s.rooms.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// 3. เปลี่ยนเฉพาะช่องที่ส่งมา
	if changes.Name != nil {
		room.Name = *changes.Name
	}
	if changes.Building != nil {
		room.Building = *changes.Building
	}

	if changes.Floor != nil {
		room.Floor = *changes.Floor
	}

	if changes.Capacity != nil {
		room.Capacity = *changes.Capacity
	}

	if changes.Status != nil {
		room.Status = *changes.Status
	}

	// 4. ตรวจข้อมูลห้อง
	if err := validateRoom(room); err != nil {
		return nil, err
	}

	// 5. บันทึก
	if err := s.rooms.Update(ctx, room); err != nil {
		return nil, err
	}
	return room, nil
}

// List คืนห้องทั้งหมด
func (s *RoomService) List(ctx context.Context) ([]domain.Room, error) {
	return s.rooms.List(ctx)
}

// FindAvailable คืนห้องที่ว่างตลอดช่วงเวลา และจุคนได้พอ
func (s *RoomService) FindAvailable(ctx context.Context, start, end time.Time, attendees int) ([]domain.Room, error) {
	// 1. เวลาเริ่มต้องอยู่ก่อนเวลาจบ
	if !start.Before(end) {
		return nil, domain.ErrValidation.WithMessage("เวลาเริ่มต้องอยู่ก่อนเวลาจบ")
	}

	// 2. ต้องมีคนเข้าประชุมอย่างน้อย 1 คน
	if attendees < 1 {
		return nil, domain.ErrValidation.WithMessage("จำนวนผู้เข้าร่วมต้องมากกว่า 0")
	}

	// 3. ค้นหา
	return s.rooms.FindAvailable(ctx, start, end, attendees)
}

// Deactivate ปิดใช้งานห้อง ทำได้เฉพาะ admin
func (s *RoomService) Deactivate(ctx context.Context, user domain.User, id uint) (*domain.Room, error) {
	// 1. ต้องเป็น admin
	if !user.IsAdmin() {
		return nil, domain.ErrForbidden
	}

	// 2. หาห้อง
	room, err := s.rooms.FindByID(ctx, id)
	if err != nil {
		return nil, err
	}

	// 3. เปลี่ยนสถานะเป็นปิด
	room.Status = domain.RoomStatusInactive

	// 4. บันทึก
	if err := s.rooms.Update(ctx, room); err != nil {
		return nil, err
	}
	return room, nil
}
