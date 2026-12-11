import { z } from 'zod'
import type { Room } from '../api/types.ts'
import { CLOSE_TIME, OPEN_TIME, thaiDateTimeToIso, timeToMinutes } from './datetime.ts'

// กฎตรวจฟอร์มด้วย zod (ตรวจก่อนส่ง ให้ผู้ใช้เห็น error ใต้ช่องทันที)
// backend ยังตรวจซ้ำเสมอ กฎที่นี่จึงช่วยเรื่องความสะดวก ไม่ได้แทนที่ backend
// ค่าจากฟอร์มเป็น string ทั้งหมด z.coerce.number() แปลงเป็นตัวเลขให้

const requiredText = (message: string) => z.string().trim().min(1, message)

const attendeesField = z.coerce
  .number()
  .int('จำนวนผู้เข้าร่วมต้องเป็นจำนวนเต็ม')
  .min(1, 'ผู้เข้าร่วมต้องมีอย่างน้อย 1 คน')

// เวลา "HH:MM" เปรียบเทียบแบบ string ได้เลย เพราะเติม 0 ข้างหน้าครบ 2 หลัก
const endAfterStart = (values: { startTime: string; endTime: string }) => values.endTime > values.startTime
const endAfterStartError = { message: 'เวลาจบต้องอยู่หลังเวลาเริ่ม', path: ['endTime'] }

// เวลาทำการ 08:00–20:00 (ตรงกับ backend: OUTSIDE_BUSINESS_HOURS) แจ้งที่ช่องที่ผิด
const businessHoursMessage = `จองได้เฉพาะเวลา ${OPEN_TIME}–${CLOSE_TIME} น.`
const startInHours = (values: { startTime: string }) => values.startTime >= OPEN_TIME
const endInHours = (values: { endTime: string }) => values.endTime <= CLOSE_TIME

// ฟอร์มค้นหาห้องว่าง (/search)
export const searchSchema = z
  .object({
    date: requiredText('กรุณาเลือกวันที่'),
    startTime: requiredText('กรุณาเลือกเวลาเริ่ม'),
    endTime: requiredText('กรุณาเลือกเวลาจบ'),
    attendees: attendeesField,
  })
  .refine(endAfterStart, endAfterStartError)
  .refine(startInHours, { message: businessHoursMessage, path: ['startTime'] })
  .refine(endInHours, { message: businessHoursMessage, path: ['endTime'] })

// ฟอร์มจองห้อง (/booking)
export const bookingSchema = z
  .object({
    roomId: z.coerce.number().int().min(1, 'กรุณาเลือกห้อง'),
    title: requiredText('กรุณากรอกหัวข้อการประชุม').max(200, 'หัวข้อยาวได้ไม่เกิน 200 ตัวอักษร'),
    attendees: attendeesField,
    date: requiredText('กรุณาเลือกวันที่'),
    startTime: requiredText('กรุณาเลือกเวลาเริ่ม'),
    endTime: requiredText('กรุณาเลือกเวลาจบ'),
  })
  .refine(endAfterStart, endAfterStartError)
  .refine(
    (values) => {
      const minutes = timeToMinutes(values.endTime) - timeToMinutes(values.startTime)
      return minutes >= 30 && minutes <= 240
    },
    { message: 'จองได้ครั้งละ 30 นาทีถึง 4 ชั่วโมง', path: ['endTime'] },
  )
  .refine(startInHours, { message: businessHoursMessage, path: ['startTime'] })
  .refine(endInHours, { message: businessHoursMessage, path: ['endTime'] })

const MAX_DAYS_AHEAD = 30
const DAY_MS = 24 * 60 * 60 * 1000

// กฎที่ต้องรู้ "เวลาตอนนี้" และ "ห้องที่เลือก" จึงสร้าง schema ตอนกดจอง แทนที่จะเป็นค่าคงที่
// ตรงกับ backend (booking_service.go): เวลาเริ่มห้ามผ่านไปแล้ว, ล่วงหน้าไม่เกิน 30 วัน, คนไม่เกินความจุ
// now รับเป็นพารามิเตอร์ ให้ test กำหนดเวลาได้
export function createBookingSchema(rooms: Room[], now: Date = new Date()) {
  return bookingSchema.superRefine((values, ctx) => {
    // เวลาที่กรอกเป็นเวลาไทย แปลงเป็นเวลาจริงก่อนเทียบกับตอนนี้
    const start = new Date(thaiDateTimeToIso(values.date, values.startTime))
    if (start.getTime() < now.getTime()) {
      ctx.addIssue({ code: 'custom', message: 'ไม่สามารถจองเวลาที่ผ่านมาแล้วได้', path: ['startTime'] })
    } else if (start.getTime() > now.getTime() + MAX_DAYS_AHEAD * DAY_MS) {
      ctx.addIssue({ code: 'custom', message: 'จองล่วงหน้าได้ไม่เกิน 30 วัน', path: ['date'] })
    }

    const room = rooms.find((r) => r.id === values.roomId)
    if (room && values.attendees > room.capacity) {
      ctx.addIssue({
        code: 'custom',
        message: `ห้องนี้รองรับได้ ${room.capacity} คน`,
        path: ['attendees'],
      })
    }
  })
}

// ฟอร์มเพิ่ม/แก้ห้อง (/admin/rooms) กฎตรงกับ api-spec
export const roomSchema = z.object({
  name: requiredText('กรุณากรอกชื่อห้อง').max(100, 'ชื่อห้องยาวได้ไม่เกิน 100 ตัวอักษร'),
  building: requiredText('กรุณากรอกอาคาร').max(100, 'ชื่ออาคารยาวได้ไม่เกิน 100 ตัวอักษร'),
  floor: requiredText('กรุณากรอกชั้น').max(10, 'ชั้นยาวได้ไม่เกิน 10 ตัวอักษร'),
  capacity: z.coerce
    .number()
    .int('ความจุต้องเป็นจำนวนเต็ม')
    .min(1, 'ความจุต้องอย่างน้อย 1 คน')
    .max(1000, 'ความจุต้องไม่เกิน 1000 คน'),
  status: z.enum(['active', 'inactive']),
})

// ตัวกรองวันที่ (/my-bookings) ไม่กรอกก็ได้ ถ้ากรอกทั้งคู่ วันจบต้องไม่ก่อนวันเริ่ม
export const bookingFilterSchema = z
  .object({ from: z.string(), to: z.string() })
  .refine((values) => !values.from || !values.to || values.to >= values.from, {
    message: 'วันที่สิ้นสุดต้องไม่อยู่ก่อนวันที่เริ่ม',
    path: ['from'],
  })

// แปลง error ของ zod เป็น { ชื่อช่อง: ข้อความแรก } เพื่อส่งให้ฟอร์มแสดงใต้ช่อง
// as: บอก TypeScript ว่า path[0] เป็นชื่อช่องของฟอร์มนั้น (schema ถูกสร้างจากชื่อช่องเดียวกัน)
export function toFieldErrors<K extends string>(error: z.ZodError): Partial<Record<K, string>> {
  const errors: Partial<Record<string, string>> = {}
  for (const issue of error.issues) {
    const key = String(issue.path[0])
    errors[key] ??= issue.message
  }
  return errors as Partial<Record<K, string>>
}
