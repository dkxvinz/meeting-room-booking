package service

import (
	"context"
	"errors"
	"strings"
	"testing"
	"time"

	"github.com/kalab/meeting-room-booking/internal/domain"
)

// fakeRoomRepo คือ RoomRepository จำลองสำหรับ RoomService จำว่าถูกเรียกอะไรบ้าง
type fakeRoomRepo struct {
	room      *domain.Room // ห้องที่ FindByID คืน (nil = ไม่พบ)
	createErr error        // เช่น ErrRoomNameTaken
	created   *domain.Room
	updated   *domain.Room
	available []domain.Room
}

func (f *fakeRoomRepo) Create(ctx context.Context, room *domain.Room) error {
	f.created = room
	return f.createErr
}

func (f *fakeRoomRepo) Update(ctx context.Context, room *domain.Room) error {
	f.updated = room
	return nil
}

func (f *fakeRoomRepo) FindByID(ctx context.Context, id uint) (*domain.Room, error) {
	if f.room == nil {
		return nil, domain.ErrRoomNotFound
	}
	copied := *f.room
	return &copied, nil
}

func (f *fakeRoomRepo) List(ctx context.Context) ([]domain.Room, error) {
	return []domain.Room{*f.room}, nil
}

func (f *fakeRoomRepo) FindAvailable(ctx context.Context, start, end time.Time, attendees int) ([]domain.Room, error) {
	return f.available, nil
}

var employee = domain.User{ID: 1, Role: domain.RoleEmployee}

func validRoom() *domain.Room {
	return &domain.Room{Name: "Meeting 1", Building: "A", Floor: "3", Capacity: 20}
}

func existingRoom() *domain.Room {
	return &domain.Room{ID: 1, Name: "Meeting 1", Building: "A", Floor: "3", Capacity: 20, Status: domain.RoomStatusActive}
}

// ---------- Create ----------

func TestRoomCreate_EmployeeForbidden(t *testing.T) {
	repo := &fakeRoomRepo{}

	err := NewRoomService(repo).Create(context.Background(), employee, validRoom())

	if !errors.Is(err, domain.ErrForbidden) {
		t.Fatalf("พนักงานต้องได้ FORBIDDEN แต่ได้: %v", err)
	}
	if repo.created != nil {
		t.Error("ต้องไม่บันทึก")
	}
}

func TestRoomCreate_DefaultsAndTrims(t *testing.T) {
	repo := &fakeRoomRepo{}
	room := validRoom()
	room.Name = "  Meeting 1  "

	if err := NewRoomService(repo).Create(context.Background(), admin, room); err != nil {
		t.Fatalf("ต้องเพิ่มได้ แต่ได้: %v", err)
	}
	if repo.created.Status != domain.RoomStatusActive {
		t.Errorf("ไม่ส่งสถานะต้องเป็น active แต่ได้ %q", repo.created.Status)
	}
	if repo.created.Name != "Meeting 1" {
		t.Errorf("ต้องตัดช่องว่างหัวท้าย แต่ได้ %q", repo.created.Name)
	}
}

func TestRoomCreate_Validation(t *testing.T) {
	cases := []struct {
		name   string
		modify func(r *domain.Room)
	}{
		{"ชื่อมีแต่ช่องว่าง", func(r *domain.Room) { r.Name = "   " }},
		{"ไม่มีอาคาร", func(r *domain.Room) { r.Building = "" }},
		{"ไม่มีชั้น", func(r *domain.Room) { r.Floor = "" }},
		{"ชื่อยาวเกิน 100", func(r *domain.Room) { r.Name = strings.Repeat("ก", 101) }},
		{"อาคารยาวเกิน 100", func(r *domain.Room) { r.Building = strings.Repeat("A", 101) }},
		{"ชั้นยาวเกิน 10", func(r *domain.Room) { r.Floor = strings.Repeat("1", 11) }},
		{"ความจุ 0", func(r *domain.Room) { r.Capacity = 0 }},
		{"ความจุ 1001", func(r *domain.Room) { r.Capacity = 1001 }},
		{"สถานะไม่รู้จัก", func(r *domain.Room) { r.Status = "deleted" }},
	}
	for _, tc := range cases {
		t.Run(tc.name, func(t *testing.T) {
			repo := &fakeRoomRepo{}
			room := validRoom()
			tc.modify(room)

			err := NewRoomService(repo).Create(context.Background(), admin, room)

			if !errors.Is(err, domain.ErrValidation) {
				t.Fatalf("ต้องได้ VALIDATION_ERROR แต่ได้: %v", err)
			}
			if repo.created != nil {
				t.Error("ข้อมูลผิดต้องไม่บันทึก")
			}
		})
	}
}

func TestRoomCreate_BoundariesOK(t *testing.T) {
	for _, capacity := range []int{1, 1000} {
		room := validRoom()
		room.Capacity = capacity
		room.Name = strings.Repeat("ก", 100)
		room.Floor = strings.Repeat("1", 10)
		if err := NewRoomService(&fakeRoomRepo{}).Create(context.Background(), admin, room); err != nil {
			t.Errorf("ความจุ %d / ชื่อ 100 / ชั้น 10 ตัวอักษร ต้องผ่าน แต่ได้: %v", capacity, err)
		}
	}
}

func TestRoomCreate_NameTaken(t *testing.T) {
	repo := &fakeRoomRepo{createErr: domain.ErrRoomNameTaken}

	err := NewRoomService(repo).Create(context.Background(), admin, validRoom())

	if !errors.Is(err, domain.ErrRoomNameTaken) {
		t.Fatalf("ต้องส่ง ROOM_NAME_TAKEN จาก repo ต่อ แต่ได้: %v", err)
	}
}

// ---------- Update ----------

func TestRoomUpdate_EmployeeForbidden(t *testing.T) {
	_, err := NewRoomService(&fakeRoomRepo{room: existingRoom()}).Update(context.Background(), employee, 1, domain.RoomUpdate{})
	if !errors.Is(err, domain.ErrForbidden) {
		t.Fatalf("ต้องได้ FORBIDDEN แต่ได้: %v", err)
	}
}

func TestRoomUpdate_NotFound(t *testing.T) {
	_, err := NewRoomService(&fakeRoomRepo{}).Update(context.Background(), admin, 99, domain.RoomUpdate{})
	if !errors.Is(err, domain.ErrRoomNotFound) {
		t.Fatalf("ต้องได้ ROOM_NOT_FOUND แต่ได้: %v", err)
	}
}

func TestRoomUpdate_OnlyChangesGivenFields(t *testing.T) {
	repo := &fakeRoomRepo{room: existingRoom()}
	capacity := 30

	room, err := NewRoomService(repo).Update(context.Background(), admin, 1, domain.RoomUpdate{Capacity: &capacity})

	if err != nil {
		t.Fatalf("ต้องแก้ได้ แต่ได้: %v", err)
	}
	want := existingRoom()
	want.Capacity = 30
	if *room != *want || *repo.updated != *want {
		t.Errorf("ต้องเปลี่ยนแค่ความจุ\nได้:  %+v\nต้อง: %+v", *room, *want)
	}
}

func TestRoomUpdate_AllFields(t *testing.T) {
	repo := &fakeRoomRepo{room: existingRoom()}
	name, building, floor, capacity, status := "Board", "B", "9", 8, domain.RoomStatusInactive

	room, err := NewRoomService(repo).Update(context.Background(), admin, 1, domain.RoomUpdate{
		Name: &name, Building: &building, Floor: &floor, Capacity: &capacity, Status: &status,
	})

	if err != nil {
		t.Fatalf("ต้องแก้ได้ แต่ได้: %v", err)
	}
	if room.Name != name || room.Building != building || room.Floor != floor || room.Capacity != capacity || room.Status != status {
		t.Errorf("ต้องเปลี่ยนทุกช่อง แต่ได้ %+v", *room)
	}
}

func TestRoomUpdate_InvalidDoesNotSave(t *testing.T) {
	repo := &fakeRoomRepo{room: existingRoom()}
	capacity := 0

	_, err := NewRoomService(repo).Update(context.Background(), admin, 1, domain.RoomUpdate{Capacity: &capacity})

	if !errors.Is(err, domain.ErrValidation) {
		t.Fatalf("ต้องได้ VALIDATION_ERROR แต่ได้: %v", err)
	}
	if repo.updated != nil {
		t.Error("ข้อมูลผิดต้องไม่บันทึก")
	}
}

// ---------- Deactivate ----------

func TestRoomDeactivate(t *testing.T) {
	repo := &fakeRoomRepo{room: existingRoom()}

	if _, err := NewRoomService(repo).Deactivate(context.Background(), employee, 1); !errors.Is(err, domain.ErrForbidden) {
		t.Fatalf("พนักงานต้องได้ FORBIDDEN แต่ได้: %v", err)
	}

	room, err := NewRoomService(repo).Deactivate(context.Background(), admin, 1)
	if err != nil {
		t.Fatalf("admin ต้องปิดได้ แต่ได้: %v", err)
	}
	if room.Status != domain.RoomStatusInactive || repo.updated.Status != domain.RoomStatusInactive {
		t.Errorf("สถานะต้องเป็น inactive แต่ได้ %q", room.Status)
	}
}

func TestRoomDeactivate_NotFound(t *testing.T) {
	_, err := NewRoomService(&fakeRoomRepo{}).Deactivate(context.Background(), admin, 99)
	if !errors.Is(err, domain.ErrRoomNotFound) {
		t.Fatalf("ต้องได้ ROOM_NOT_FOUND แต่ได้: %v", err)
	}
}

// ---------- FindAvailable / List ----------

func TestRoomFindAvailable(t *testing.T) {
	repo := &fakeRoomRepo{available: []domain.Room{*existingRoom()}}
	s := NewRoomService(repo)
	start := testNow
	end := testNow.Add(time.Hour)

	if _, err := s.FindAvailable(context.Background(), end, start, 5); !errors.Is(err, domain.ErrValidation) {
		t.Errorf("เวลาเริ่มหลังเวลาจบต้องได้ VALIDATION_ERROR แต่ได้: %v", err)
	}
	if _, err := s.FindAvailable(context.Background(), start, start, 5); !errors.Is(err, domain.ErrValidation) {
		t.Errorf("เวลาเริ่มเท่ากับเวลาจบต้องได้ VALIDATION_ERROR แต่ได้: %v", err)
	}
	if _, err := s.FindAvailable(context.Background(), start, end, 0); !errors.Is(err, domain.ErrValidation) {
		t.Errorf("ผู้เข้าร่วม 0 คนต้องได้ VALIDATION_ERROR แต่ได้: %v", err)
	}

	rooms, err := s.FindAvailable(context.Background(), start, end, 5)
	if err != nil || len(rooms) != 1 {
		t.Fatalf("ต้องได้ 1 ห้อง แต่ได้ %d ห้อง, err=%v", len(rooms), err)
	}
}

func TestRoomList(t *testing.T) {
	rooms, err := NewRoomService(&fakeRoomRepo{room: existingRoom()}).List(context.Background())
	if err != nil || len(rooms) != 1 {
		t.Fatalf("ต้องได้ 1 ห้อง แต่ได้ %d, err=%v", len(rooms), err)
	}
}
