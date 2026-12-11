import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Booking, Room } from '../../api/types.ts'
import { BookingFilters } from './BookingFilters.tsx'
import { BookingList } from './BookingList.tsx'

// ข้อมูลสำหรับ test เท่านั้น
const rooms: Room[] = [{ id: 1, name: 'Meeting 1', building: 'A', floor: '3', capacity: 20, status: 'active' }]
const now = new Date('2026-12-14T08:00:00+07:00')

function booking(overrides: Partial<Booking>): Booking {
  return {
    id: 1,
    room_id: 1,
    user_id: 1,
    title: 'ประชุมทีม',
    attendees: 5,
    start_time: '2026-12-15T02:00:00Z', // 15 ธ.ค. 09:00 เวลาไทย (ยังไม่ถึง)
    end_time: '2026-12-15T03:00:00Z',
    status: 'active',
    ...overrides,
  }
}

describe('BookingList', () => {
  it('แสดงชื่อห้อง วันที่ และเวลาเป็นแบบไทย', () => {
    render(<BookingList bookings={[booking({})]} rooms={rooms} onCancel={() => {}} now={now} />)

    // ตารางมี 2 แบบ (จอใหญ่/มือถือ) จึงเจอข้อความละ 2 ที่
    expect(screen.getAllByText('Meeting 1')).toHaveLength(2)
    expect(screen.getAllByText('15 ธ.ค. 2569', { exact: false })).not.toHaveLength(0)
    expect(screen.getAllByText('09:00–10:00', { exact: false })).not.toHaveLength(0)
    expect(screen.getAllByText('ยืนยันแล้ว')).toHaveLength(2)
  })

  it('ไม่รู้จักห้อง (เช่น ข้อมูลห้องยังโหลดไม่เสร็จ) → แสดง "ห้อง #id"', () => {
    render(<BookingList bookings={[booking({ room_id: 99 })]} rooms={[]} onCancel={() => {}} now={now} />)
    expect(screen.getAllByText('ห้อง #99')).toHaveLength(2)
  })

  it('ปุ่มยกเลิกมีเฉพาะการจองที่ active และยังไม่เริ่ม (ตรงกับกฎ backend)', () => {
    const bookings = [
      booking({ id: 1, title: 'ยังไม่เริ่ม' }),
      booking({ id: 2, title: 'ยกเลิกแล้ว', status: 'cancelled' }),
      booking({ id: 3, title: 'เริ่มไปแล้ว', start_time: '2026-12-14T00:00:00Z', end_time: '2026-12-14T02:00:00Z' }),
    ]
    render(<BookingList bookings={bookings} rooms={rooms} onCancel={() => {}} now={now} />)

    // จอใหญ่ "ยกเลิก" + มือถือ "ยกเลิกการจอง" ของรายการแรกเท่านั้น
    expect(screen.getAllByRole('button', { name: /^ยกเลิก/ })).toHaveLength(2)
  })

  it('กดยกเลิก → ส่งการจองนั้นออกไป (หน้าเพจเปิดป๊อปอัปยืนยันต่อ)', () => {
    const onCancel = vi.fn()
    const item = booking({})
    render(<BookingList bookings={[item]} rooms={rooms} onCancel={onCancel} now={now} />)

    fireEvent.click(screen.getByRole('button', { name: 'ยกเลิก' }))
    expect(onCancel).toHaveBeenCalledWith(item)
  })
})

describe('BookingFilters', () => {
  it('กดกรอง → ส่งช่วงวันที่ที่กรอก', () => {
    const onApply = vi.fn()
    render(<BookingFilters values={{ from: '', to: '' }} onApply={onApply} />)

    fireEvent.change(screen.getByLabelText('ตั้งแต่วันที่'), { target: { value: '2026-12-01' } })
    fireEvent.change(screen.getByLabelText('ถึงวันที่'), { target: { value: '2026-12-31' } })
    fireEvent.click(screen.getByRole('button', { name: 'กรอง' }))

    expect(onApply).toHaveBeenCalledWith({ from: '2026-12-01', to: '2026-12-31' })
  })

  it('ล้างตัวกรอง → ช่องว่างและส่งค่าว่างทันที', () => {
    const onApply = vi.fn()
    render(<BookingFilters values={{ from: '2026-12-01', to: '2026-12-31' }} onApply={onApply} />)

    fireEvent.click(screen.getByRole('button', { name: 'ล้างตัวกรอง' }))

    expect(onApply).toHaveBeenCalledWith({ from: '', to: '' })
    expect(screen.getByLabelText('ตั้งแต่วันที่')).toHaveValue('')
  })

  it('แสดง error ของตัวกรอง', () => {
    render(<BookingFilters values={{ from: '', to: '' }} error="วันที่สิ้นสุดต้องไม่อยู่ก่อนวันที่เริ่ม" onApply={() => {}} />)
    expect(screen.getByLabelText('ตั้งแต่วันที่')).toHaveAccessibleDescription('วันที่สิ้นสุดต้องไม่อยู่ก่อนวันที่เริ่ม')
  })
})
