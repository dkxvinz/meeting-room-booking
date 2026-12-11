// ตัวช่วยจัดรูปแบบวันเวลาสำหรับ "แสดงผล" ใน component เท่านั้น
// การแปลงค่าจากฟอร์มเป็น ISO เพื่อส่ง backend อยู่ใน src/lib/datetime.ts
import { TIME_ZONE } from '../lib/datetime.ts'

// ส่งต่อของที่ย้ายไป lib/ เพื่อให้ component เดิม import จากที่นี่ได้เหมือนเดิม
export { TIME_ZONE, addDays, todayInThailand } from '../lib/datetime.ts'

// "2026-12-20T03:00:00Z" → "20 ธ.ค. 2569"
export function formatThaiDate(iso: string): string {
  return new Intl.DateTimeFormat('th-TH', {
    timeZone: TIME_ZONE,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(iso))
}

// "2026-12-20T03:00:00Z" → "10:00"
export function formatThaiTime(iso: string): string {
  return new Intl.DateTimeFormat('th-TH', {
    timeZone: TIME_ZONE,
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date(iso))
}

// "2026-12-20" → "ธันวาคม 2569"
export function formatThaiMonth(date: string): string {
  return new Intl.DateTimeFormat('th-TH', { timeZone: TIME_ZONE, month: 'long', year: 'numeric' }).format(
    new Date(`${date}T12:00:00+07:00`),
  )
}

// "2026-12-20" → { weekday: "อา.", day: "20" } สำหรับปุ่มเลือกวัน
export function formatDayChip(date: string): { weekday: string; day: string } {
  const d = new Date(`${date}T12:00:00+07:00`)
  return {
    weekday: new Intl.DateTimeFormat('th-TH', { timeZone: TIME_ZONE, weekday: 'short' }).format(d),
    day: new Intl.DateTimeFormat('th-TH', { timeZone: TIME_ZONE, day: 'numeric' }).format(d),
  }
}
