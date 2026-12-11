import { describe, expect, it } from 'vitest'
import { addDays, addMinutesToTime, thaiDateTimeToIso, thaiDayRange, timeToMinutes, todayInThailand } from './datetime.ts'

describe('datetime', () => {
  it('แปลงเวลาไทยเป็น ISO (UTC) โดยลบ 7 ชั่วโมง', () => {
    expect(thaiDateTimeToIso('2026-12-20', '09:00')).toBe('2026-12-20T02:00:00.000Z')
  })

  it('เวลาไทยช่วงเช้ามืดเป็นวันก่อนหน้าใน UTC', () => {
    expect(thaiDateTimeToIso('2026-12-20', '03:00')).toBe('2026-12-19T20:00:00.000Z')
  })

  it('ช่วงทั้งวันเริ่มเที่ยงคืนไทย ถึงเที่ยงคืนของวันถัดไป (ข้ามเดือนได้)', () => {
    expect(thaiDayRange('2026-12-31')).toEqual({
      from: '2026-12-30T17:00:00.000Z',
      to: '2026-12-31T17:00:00.000Z',
    })
  })

  it('วันนี้ใช้วันตามเวลาไทย ไม่ใช่วันของ UTC', () => {
    // 20 ธ.ค. 18:00 UTC = 21 ธ.ค. 01:00 เวลาไทย
    expect(todayInThailand(new Date('2026-12-20T18:00:00Z'))).toBe('2026-12-21')
  })

  it('บวกนาทีให้เวลา และคืนค่าว่างถ้าเลยเที่ยงคืน', () => {
    expect(addMinutesToTime('09:30', 60)).toBe('10:30')
    expect(addMinutesToTime('23:30', 60)).toBe('')
  })

  it('ถึงเที่ยงคืนพอดีก็ถือว่าเลยวัน (input เวลาใส่ 24:00 ไม่ได้)', () => {
    expect(addMinutesToTime('23:30', 30)).toBe('')
    expect(addMinutesToTime('23:00', 30)).toBe('23:30')
  })

  it('แปลงเวลาเป็นนาทีนับจากเที่ยงคืน', () => {
    expect(timeToMinutes('00:00')).toBe(0)
    expect(timeToMinutes('09:30')).toBe(570)
    expect(timeToMinutes('23:59')).toBe(1439)
  })

  it('บวก/ลบวัน ข้ามเดือน ข้ามปี และวันที่ 29 ก.พ. ได้ถูก', () => {
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01')
    expect(addDays('2027-01-01', -1)).toBe('2026-12-31')
    expect(addDays('2028-02-28', 1)).toBe('2028-02-29') // ปีอธิกสุรทิน
    expect(addDays('2027-02-28', 1)).toBe('2027-03-01')
    expect(addDays('2026-12-14', 7)).toBe('2026-12-21')
  })
})
