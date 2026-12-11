import { describe, expect, it } from 'vitest'
import { ApiError, getErrorMessage } from './errors.ts'

describe('getErrorMessage', () => {
  it('code ที่รู้จัก → ข้อความภาษาไทยจากตาราง (ไม่ใช้ข้อความภาษาอังกฤษจาก backend)', () => {
    const error = new ApiError(409, { code: 'ROOM_NAME_TAKEN', message: 'room name taken' })
    expect(getErrorMessage(error)).toBe('อาคารนี้มีห้องชื่อนี้แล้ว กรุณาใช้ชื่ออื่น')
  })

  it('VALIDATION_ERROR ไม่อยู่ในตาราง → ใช้ข้อความจาก backend ที่บอกว่าผิดตรงไหน', () => {
    const error = new ApiError(400, { code: 'VALIDATION_ERROR', message: 'attendees must be at least 1' })
    expect(getErrorMessage(error)).toBe('attendees must be at least 1')
  })

  it('code ไม่รู้จักและไม่มีข้อความ → ข้อความกลาง', () => {
    const error = new ApiError(418, { code: 'SOMETHING_NEW', message: '' })
    expect(getErrorMessage(error)).toBe('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง')
  })

  it('TypeError (fetch ส่ง request ไม่ออก) → ข้อความเรื่องการเชื่อมต่อ', () => {
    expect(getErrorMessage(new TypeError('Failed to fetch'))).toBe(
      'เชื่อมต่อระบบไม่ได้ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่',
    )
  })

  it('error อื่น (เช่น บั๊กในโค้ด) → ข้อความกลาง ไม่โทษการเชื่อมต่อ', () => {
    expect(getErrorMessage(new Error('boom'))).toBe('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง')
    expect(getErrorMessage('ไม่ใช่ Error')).toBe('เกิดข้อผิดพลาด กรุณาลองใหม่อีกครั้ง')
  })

  it('ApiError เก็บ status, code และข้อความจาก backend ไว้ครบ', () => {
    const error = new ApiError(404, { code: 'ROOM_NOT_FOUND', message: 'room not found' })
    expect(error).toBeInstanceOf(Error)
    expect(error).toMatchObject({ name: 'ApiError', status: 404, code: 'ROOM_NOT_FOUND', message: 'room not found' })
  })
})
