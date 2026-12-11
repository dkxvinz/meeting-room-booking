import { describe, expect, it } from 'vitest'
import { formatDayChip, formatThaiDate, formatThaiMonth, formatThaiTime } from './format.ts'

// แสดงผลเป็นเวลาไทยเสมอ ไม่ว่าเครื่องที่รันจะตั้ง timezone อะไร
describe('format', () => {
  it('วันที่แบบไทย ปี พ.ศ.', () => {
    expect(formatThaiDate('2026-12-20T03:00:00Z')).toBe('20 ธ.ค. 2569')
  })

  it('เวลา UTC ตอนดึก แสดงเป็นวันถัดไปตามเวลาไทย', () => {
    // 20 ธ.ค. 18:00 UTC = 21 ธ.ค. 01:00 เวลาไทย
    expect(formatThaiDate('2026-12-20T18:00:00Z')).toBe('21 ธ.ค. 2569')
    expect(formatThaiTime('2026-12-20T18:00:00Z')).toBe('01:00')
  })

  it('เวลาแบบ 24 ชั่วโมง', () => {
    expect(formatThaiTime('2026-12-20T02:30:00Z')).toBe('09:30')
    expect(formatThaiTime('2026-12-20T10:00:00Z')).toBe('17:00')
  })

  it('ชื่อเดือนเต็มและปี พ.ศ. สำหรับหัวแถบเลือกวัน', () => {
    expect(formatThaiMonth('2026-12-20')).toBe('ธันวาคม 2569')
    expect(formatThaiMonth('2027-01-05')).toBe('มกราคม 2570')
  })

  it('ปุ่มเลือกวัน: ชื่อวันย่อและเลขวัน', () => {
    // 20 ธ.ค. 2026 เป็นวันอาทิตย์
    expect(formatDayChip('2026-12-20')).toEqual({ weekday: 'อา.', day: '20' })
  })
})
