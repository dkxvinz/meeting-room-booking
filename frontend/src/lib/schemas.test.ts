import { describe, expect, it } from 'vitest'
import type { z } from 'zod'
import type { Room } from '../api/types.ts'
import { bookingFilterSchema, bookingSchema, createBookingSchema, roomSchema, searchSchema, toFieldErrors } from './schemas.ts'

const validBooking = {
  roomId: '1',
  title: 'ประชุมทีม',
  attendees: '5',
  date: '2026-12-20',
  startTime: '09:00',
  endTime: '10:00',
}

const validSearch = { date: '2026-12-20', startTime: '09:00', endTime: '10:00', attendees: '5' }

const validRoom = { name: 'A1', building: 'A', floor: '1', capacity: '10', status: 'active' }

// ตรวจแล้วคืน error รายช่อง (ผ่าน = {})
function fieldErrors(schema: z.ZodType, values: object): Partial<Record<string, string>> {
  const result = schema.safeParse(values)
  return result.success ? {} : toFieldErrors(result.error)
}

describe('searchSchema', () => {
  it('ข้อมูลครบ ผ่าน และแปลงจำนวนคนเป็นตัวเลข', () => {
    const result = searchSchema.safeParse(validSearch)
    expect(result.success).toBe(true)
    expect(result.data?.attendees).toBe(5)
  })

  it('ฟอร์มว่างทั้งหมด → error ครบทุกช่อง', () => {
    expect(fieldErrors(searchSchema, { date: '', startTime: '', endTime: '', attendees: '' })).toEqual({
      date: 'กรุณาเลือกวันที่',
      startTime: 'กรุณาเลือกเวลาเริ่ม',
      endTime: 'กรุณาเลือกเวลาจบ',
      attendees: 'ผู้เข้าร่วมต้องมีอย่างน้อย 1 คน',
    })
  })

  it('จำนวนคนต้องเป็นจำนวนเต็มอย่างน้อย 1', () => {
    expect(fieldErrors(searchSchema, { ...validSearch, attendees: '0' }).attendees).toBe('ผู้เข้าร่วมต้องมีอย่างน้อย 1 คน')
    expect(fieldErrors(searchSchema, { ...validSearch, attendees: '2.5' }).attendees).toBe('จำนวนผู้เข้าร่วมต้องเป็นจำนวนเต็ม')
  })

  it('เวลาจบเท่ากับเวลาเริ่มไม่ผ่าน', () => {
    expect(fieldErrors(searchSchema, { ...validSearch, endTime: '09:00' }).endTime).toBe('เวลาจบต้องอยู่หลังเวลาเริ่ม')
  })
})

describe('bookingSchema', () => {
  it('ข้อมูลครบ ผ่าน และแปลงตัวเลขจาก string ให้', () => {
    const result = bookingSchema.safeParse(validBooking)
    expect(result.success).toBe(true)
    expect(result.data).toMatchObject({ roomId: 1, attendees: 5 })
  })

  it('เวลาจบก่อนเวลาเริ่ม → error ที่ช่องเวลาจบ', () => {
    expect(fieldErrors(bookingSchema, { ...validBooking, endTime: '08:00' })).toEqual({
      endTime: 'เวลาจบต้องอยู่หลังเวลาเริ่ม',
    })
  })

  it('ระยะเวลา: 30 นาทีและ 4 ชั่วโมงพอดีผ่าน, สั้นหรือยาวกว่านั้นไม่ผ่าน', () => {
    expect(bookingSchema.safeParse({ ...validBooking, endTime: '09:30' }).success).toBe(true)
    expect(bookingSchema.safeParse({ ...validBooking, endTime: '13:00' }).success).toBe(true)
    expect(fieldErrors(bookingSchema, { ...validBooking, endTime: '09:20' }).endTime).toBe('จองได้ครั้งละ 30 นาทีถึง 4 ชั่วโมง')
    expect(fieldErrors(bookingSchema, { ...validBooking, endTime: '13:30' }).endTime).toBe('จองได้ครั้งละ 30 นาทีถึง 4 ชั่วโมง')
  })

  it('ยังไม่เลือกห้อง → กรุณาเลือกห้อง', () => {
    expect(fieldErrors(bookingSchema, { ...validBooking, roomId: '' }).roomId).toBe('กรุณาเลือกห้อง')
  })

  it('หัวข้อเป็นช่องว่างล้วน หรือยาวเกิน 200 ตัวอักษรไม่ผ่าน', () => {
    expect(fieldErrors(bookingSchema, { ...validBooking, title: '   ' }).title).toBe('กรุณากรอกหัวข้อการประชุม')
    expect(fieldErrors(bookingSchema, { ...validBooking, title: 'ก'.repeat(201) }).title).toBe(
      'หัวข้อยาวได้ไม่เกิน 200 ตัวอักษร',
    )
    expect(bookingSchema.safeParse({ ...validBooking, title: 'ก'.repeat(200) }).success).toBe(true)
  })

  it('ตัดช่องว่างหน้า-หลังหัวข้อออกก่อนส่ง', () => {
    expect(bookingSchema.safeParse({ ...validBooking, title: '  ประชุม  ' }).data?.title).toBe('ประชุม')
  })
})

describe('roomSchema', () => {
  it('ข้อมูลครบ ผ่าน', () => {
    expect(roomSchema.safeParse(validRoom).data).toEqual({ ...validRoom, capacity: 10 })
  })

  it('ความจุ 1 และ 1000 ผ่าน, 0 และ 1001 ไม่ผ่าน (ตรงกับกฎ backend)', () => {
    expect(roomSchema.safeParse({ ...validRoom, capacity: '1' }).success).toBe(true)
    expect(roomSchema.safeParse({ ...validRoom, capacity: '1000' }).success).toBe(true)
    expect(fieldErrors(roomSchema, { ...validRoom, capacity: '0' }).capacity).toBe('ความจุต้องอย่างน้อย 1 คน')
    expect(fieldErrors(roomSchema, { ...validRoom, capacity: '1001' }).capacity).toBe('ความจุต้องไม่เกิน 1000 คน')
  })

  it('ช่องข้อความว่างหรือยาวเกินกำหนดไม่ผ่าน', () => {
    expect(fieldErrors(roomSchema, { ...validRoom, name: '', building: '', floor: '' })).toEqual({
      name: 'กรุณากรอกชื่อห้อง',
      building: 'กรุณากรอกอาคาร',
      floor: 'กรุณากรอกชั้น',
    })
    expect(fieldErrors(roomSchema, { ...validRoom, floor: '12345678901' }).floor).toBe('ชั้นยาวได้ไม่เกิน 10 ตัวอักษร')
  })

  it('สถานะต้องเป็น active หรือ inactive เท่านั้น', () => {
    expect(roomSchema.safeParse({ ...validRoom, status: 'inactive' }).success).toBe(true)
    expect(roomSchema.safeParse({ ...validRoom, status: 'deleted' }).success).toBe(false)
  })
})

describe('bookingFilterSchema', () => {
  it('ไม่กรอกเลย หรือกรอกช่องเดียว ผ่าน', () => {
    expect(bookingFilterSchema.safeParse({ from: '', to: '' }).success).toBe(true)
    expect(bookingFilterSchema.safeParse({ from: '2026-12-01', to: '' }).success).toBe(true)
    expect(bookingFilterSchema.safeParse({ from: '', to: '2026-12-01' }).success).toBe(true)
  })

  it('วันเดียวกันผ่าน, วันสิ้นสุดก่อนวันเริ่มไม่ผ่าน', () => {
    expect(bookingFilterSchema.safeParse({ from: '2026-12-10', to: '2026-12-10' }).success).toBe(true)
    const result = bookingFilterSchema.safeParse({ from: '2026-12-10', to: '2026-12-09' })
    expect(result.error?.issues[0]).toMatchObject({ message: 'วันที่สิ้นสุดต้องไม่อยู่ก่อนวันที่เริ่ม', path: ['from'] })
  })
})

describe('เวลาทำการ 08:00–20:00 (ทั้งฟอร์มค้นหาและฟอร์มจอง)', () => {
  const message = 'จองได้เฉพาะเวลา 08:00–20:00 น.'

  it('08:00–09:00 และ 19:00–20:00 พอดีผ่าน', () => {
    expect(fieldErrors(bookingSchema, { ...validBooking, startTime: '08:00', endTime: '09:00' })).toEqual({})
    expect(fieldErrors(bookingSchema, { ...validBooking, startTime: '19:00', endTime: '20:00' })).toEqual({})
  })

  it('เริ่มก่อน 08:00 → error ที่เวลาเริ่ม, จบหลัง 20:00 → error ที่เวลาจบ', () => {
    expect(fieldErrors(bookingSchema, { ...validBooking, startTime: '07:30', endTime: '08:30' })).toEqual({
      startTime: message,
    })
    expect(fieldErrors(bookingSchema, { ...validBooking, startTime: '19:30', endTime: '20:30' })).toEqual({
      endTime: message,
    })
  })

  it('ฟอร์มค้นหาใช้กฎเดียวกัน', () => {
    expect(fieldErrors(searchSchema, { ...validSearch, startTime: '19:30', endTime: '20:30' })).toEqual({
      endTime: message,
    })
  })
})

describe('toFieldErrors', () => {
  it('ช่องเดียวผิดหลายข้อ เก็บข้อความแรกไว้ข้อเดียว', () => {
    // 08:00 → 07:00: ผิดทั้ง "จบก่อนเริ่ม" และ "ระยะเวลา" แต่แสดงข้อแรก
    expect(fieldErrors(bookingSchema, { ...validBooking, startTime: '08:00', endTime: '07:00' })).toEqual({
      endTime: 'เวลาจบต้องอยู่หลังเวลาเริ่ม',
    })
  })
})

describe('createBookingSchema (กฎที่ต้องรู้เวลาปัจจุบันและห้อง)', () => {
  const rooms: Room[] = [{ id: 1, name: 'Meeting 1', building: 'A', floor: '3', capacity: 10, status: 'active' }]
  // ตอนนี้ = 14 ธ.ค. 2569 08:00 เวลาไทย
  const now = new Date('2026-12-14T08:00:00+07:00')
  const schema = createBookingSchema(rooms, now)

  it('อยู่ในกฎทั้งหมด ผ่าน', () => {
    expect(fieldErrors(schema, validBooking)).toEqual({})
  })

  it('เวลาเริ่มผ่านไปแล้ว (เมื่อวาน 09:00 ตามเวลาไทย) ไม่ผ่าน', () => {
    expect(fieldErrors(schema, { ...validBooking, date: '2026-12-13', startTime: '09:00', endTime: '10:00' })).toEqual({
      startTime: 'ไม่สามารถจองเวลาที่ผ่านมาแล้วได้',
    })
  })

  it('ล่วงหน้า 30 วันพอดีผ่าน เกินไปไม่ผ่าน', () => {
    expect(fieldErrors(schema, { ...validBooking, date: '2027-01-13', startTime: '08:00', endTime: '09:00' })).toEqual({})
    expect(fieldErrors(schema, { ...validBooking, date: '2027-01-13', startTime: '08:30', endTime: '09:30' })).toEqual({
      date: 'จองล่วงหน้าได้ไม่เกิน 30 วัน',
    })
  })

  it('คนเกินความจุของห้องที่เลือก ไม่ผ่าน (เท่ากับความจุผ่าน)', () => {
    expect(fieldErrors(schema, { ...validBooking, attendees: '10' })).toEqual({})
    expect(fieldErrors(schema, { ...validBooking, attendees: '11' })).toEqual({ attendees: 'ห้องนี้รองรับได้ 10 คน' })
  })
})
