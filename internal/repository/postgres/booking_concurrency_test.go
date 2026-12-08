package postgres

import (
	"context"
	"errors"
	"os"
	"sync"
	"testing"
	"time"

	"github.com/joho/godotenv"
	"github.com/kalab/meeting-room-booking/internal/config"
	"github.com/kalab/meeting-room-booking/internal/domain"
)

// TestCreateIfAvailable_Concurrent จองห้องเดียวกันเวลาเดียวกันพร้อมกัน ต้องสำเร็จแค่ 1
func TestCreateIfAvailable_Concurrent(t *testing.T) {
	if os.Getenv("RUN_DB_TEST") == "" {
		t.Skip("ตั้ง RUN_DB_TEST=1 เพื่อทดสอบกับฐานข้อมูลจริง")
	}

	// 1. เตรียม: ต่อฐานข้อมูลจริง
	_ = godotenv.Load("../../../.env")
	cfg, err := config.Load()
	if err != nil {
		t.Fatal(err)
	}
	db, err := Connect(cfg.DSN())
	if err != nil {
		t.Fatal(err)
	}
	repo := NewBookingRepo(db)

	// ลบข้อมูลทดสอบทิ้งเมื่อจบ
	const title = "concurrency test"
	t.Cleanup(func() { db.Where("title = ?", title).Delete(&BookingModel{}) })

	// 2. เรียก: จองพร้อมกัน 20 คน
	const people = 20
	start := time.Date(2099, 1, 1, 3, 0, 0, 0, time.UTC)
	results := make([]error, people)
	ready := make(chan struct{})
	var wg sync.WaitGroup
	for i := range people {
		wg.Add(1)
		go func() {
			defer wg.Done()
			<-ready // รอสัญญาณ เพื่อเริ่มพร้อมกัน
			results[i] = repo.CreateIfAvailable(context.Background(), &domain.Booking{
				RoomID:    1,
				UserID:    1,
				Title:     title,
				Attendees: 5,
				StartTime: start,
				EndTime:   start.Add(time.Hour),
				Status:    domain.BookingStatusActive,
			})
		}()
	}
	close(ready) // ปล่อยทุกคนพร้อมกัน
	wg.Wait()    // รอจนครบทุกคน

	// 3. เช็ก: นับผล
	success, notAvailable := 0, 0
	for _, err := range results {
		switch {
		case err == nil:
			success++
		case errors.Is(err, domain.ErrRoomNotAvailable):
			notAvailable++
		default:
			t.Errorf("error ที่ไม่คาดคิด: %v", err)
		}
	}
	t.Logf("สำเร็จ %d, ห้องไม่ว่าง %d", success, notAvailable)
	if success != 1 || notAvailable != people-1 {
		t.Fatalf("ต้องสำเร็จ 1 และห้องไม่ว่าง %d", people-1)
	}
}
