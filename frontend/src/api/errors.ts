import type { ErrorInfo } from './types'

// error ที่ได้จาก API: เก็บ HTTP status กับ code ไว้ให้โค้ดส่วนอื่นเช็กต่อได้
export class ApiError extends Error {
  status: number
  code: string

  constructor(status: number, info: ErrorInfo) {
    super(info.message) // ข้อความจาก backend เก็บไว้ใน error.message
    this.name = 'ApiError'
    this.status = status
    this.code = info.code
  }
}

// code → ข้อความสำหรับผู้ใช้
// ไม่ใส่ VALIDATION_ERROR เพราะเกิดได้หลายสาเหตุ ให้ใช้ข้อความจาก backend ที่บอกว่าผิดตรงไหน
const errorMessages: Record<string, string> = {
  UNAUTHENTICATED: 'ไม่พบผู้ใช้ที่เลือก กรุณาเลือกผู้ใช้จากเมนูด้านบน',
  FORBIDDEN: 'คุณไม่มีสิทธิ์ทำรายการนี้',
  ROOM_NOT_FOUND: 'ไม่พบห้องประชุมนี้',
  BOOKING_NOT_FOUND: 'ไม่พบการจองนี้',
  ROOM_NAME_TAKEN: 'อาคารนี้มีห้องชื่อนี้แล้ว กรุณาใช้ชื่ออื่น',
  ROOM_NOT_AVAILABLE: 'มีคนจองห้องนี้ในช่วงเวลานี้แล้ว กรุณาเลือกเวลาอื่น',
  BOOKING_ALREADY_CANCELLED: 'การจองนี้ถูกยกเลิกไปแล้ว',
  ROOM_INACTIVE: 'ห้องนี้ปิดใช้งานอยู่ กรุณาเลือกห้องอื่น',
  CAPACITY_EXCEEDED: 'จำนวนผู้เข้าร่วมเกินความจุของห้อง',
  BOOKING_IN_PAST: 'ไม่สามารถจองเวลาที่ผ่านมาแล้วได้',
  INVALID_DURATION: 'ระยะเวลาการจองต้องอยู่ระหว่าง 30 นาที ถึง 4 ชั่วโมง',
  BOOKING_TOO_FAR_AHEAD: 'จองล่วงหน้าได้ไม่เกิน 30 วัน',
  OUTSIDE_BUSINESS_HOURS: 'จองได้เฉพาะเวลา 08:00–20:00 น.',
  BOOKING_ALREADY_STARTED: 'ยกเลิกไม่ได้ เพราะการประชุมเริ่มไปแล้ว',
  REQUEST_ERROR: 'เกิดข้อผิดพลาดในการส่งคำขอ กรุณาลองใหม่อีกครั้ง',
  INTERNAL_SERVER_ERROR: 'ระบบขัดข้อง กรุณาลองใหม่ภายหลัง',
}

const fallbackMessage = 'เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง'

export function getErrorMessage(error: unknown): string {
  // error จาก API: ใช้ข้อความในตารางก่อน ถ้าไม่มี ใช้ข้อความจาก backend ถ้าไม่มีอีก ใช้ข้อความกลาง
  if (error instanceof ApiError) {
    return errorMessages[error.code] ?? (error.message || fallbackMessage)
  }

  // fetch throw TypeError เมื่อส่ง request ไม่ออก เช่น เน็ตหลุด หรือ dev server ปิด
  if (error instanceof TypeError) {
    return 'เชื่อมต่อระบบไม่ได้ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่'
  }
  // error อื่น ๆ เช่น บั๊กในโค้ด ไม่ควรบอกผู้ใช้ว่าเป็นปัญหาการเชื่อมต่อ
  return fallbackMessage
}