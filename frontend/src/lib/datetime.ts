// แปลงวันเวลาไทย ↔ ISO 8601
// ผู้ใช้กรอกและเห็นเวลาไทยเสมอ ส่วน backend รับและตอบเป็น ISO (UTC)
// ประเทศไทยไม่มีเวลาออมแสง จึงใช้ +07:00 คงที่ได้

export const TIME_ZONE = 'Asia/Bangkok'
const THAI_OFFSET = '+07:00'

// เวลาทำการ (เวลาไทย) ตรงกับ backend (service/business_hours.go): เริ่มไม่ก่อน 08:00 และจบไม่เกิน 20:00
// ใช้ทั้งตารางการใช้ห้อง, กฎ zod และการเติมเวลาจบให้อัตโนมัติ · แก้ช่วงเวลาที่นี่ที่เดียว
export const OPEN_TIME = '08:00'
export const CLOSE_TIME = '20:00'

// "2026-12-20" + "09:00" (เวลาไทย) → "2026-12-20T02:00:00.000Z"
export function thaiDateTimeToIso(date: string, time: string): string {
  return new Date(`${date}T${time}:00${THAI_OFFSET}`).toISOString()
}

// วันนี้ตามเวลาไทย ในรูป "YYYY-MM-DD" (en-CA ให้รูปแบบนี้พอดี)
export function todayInThailand(now: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE }).format(now)
}

// "2026-12-20" + 1 → "2026-12-21" (คิดแบบ UTC เพื่อไม่ให้ timezone ของเครื่องมาเกี่ยว)
export function addDays(date: string, days: number): string {
  const d = new Date(`${date}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + days)
  return d.toISOString().slice(0, 10)
}

// ทั้งวันตามเวลาไทย → { from: 00:00 ของวันนั้น, to: 00:00 ของวันถัดไป } เป็น ISO
export function thaiDayRange(date: string): { from: string; to: string } {
  return {
    from: thaiDateTimeToIso(date, '00:00'),
    to: thaiDateTimeToIso(addDays(date, 1), '00:00'),
  }
}

// "09:30" → 570 (นาทีนับจากเที่ยงคืน)
export function timeToMinutes(time: string): number {
  const [hours, minutes] = time.split(':').map(Number)
  return hours * 60 + minutes
}

// "09:30" + 60 → "10:30" · ถ้าเลยเที่ยงคืนคืน "" (ให้ผู้ใช้เลือกเอง)
export function addMinutesToTime(time: string, minutes: number): string {
  const total = timeToMinutes(time) + minutes
  if (total >= 24 * 60) {
    return ''
  }
  const hh = String(Math.floor(total / 60)).padStart(2, '0')
  const mm = String(total % 60).padStart(2, '0')
  return `${hh}:${mm}`
}
