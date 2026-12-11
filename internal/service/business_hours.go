package service

import "time"

// เวลาทำการของห้องประชุม (เวลาไทย) จองได้ตั้งแต่ 08:00 และต้องจบไม่เกิน 20:00
const (
	openHour  = 8
	closeHour = 20
)

// เวลาไทย UTC+7 ไม่มีเวลาออมแสง จึงใช้ FixedZone ได้
// (ไม่ใช้ time.LoadLocation เพราะบน Windows ที่ไม่มีฐานข้อมูล timezone จะโหลดไม่ได้)
var thaiTime = time.FixedZone("Asia/Bangkok", 7*60*60)

// withinBusinessHours: เวลาเริ่มไม่ก่อน 08:00 และเวลาจบไม่เกิน 20:00 ของวันเดียวกับเวลาเริ่ม (ตามเวลาไทย)
// client ส่งเวลามาเป็น timezone ไหนก็ได้ จึงแปลงเป็นเวลาไทยก่อนเทียบ
// เทียบกับ 20:00 ของ "วันที่เริ่ม" ทำให้การจองข้ามคืนไม่ผ่านไปด้วย
func withinBusinessHours(start, end time.Time) bool {
	s := start.In(thaiTime)
	open := time.Date(s.Year(), s.Month(), s.Day(), openHour, 0, 0, 0, thaiTime)
	closing := time.Date(s.Year(), s.Month(), s.Day(), closeHour, 0, 0, 0, thaiTime)
	return !s.Before(open) && !end.After(closing)
}
