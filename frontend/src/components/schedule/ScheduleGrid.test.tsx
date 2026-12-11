import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Room } from '../../api/types.ts'
import { ScheduleGrid } from './ScheduleGrid.tsx'

// ข้อมูลสำหรับ test เท่านั้น (ไม่ได้ใช้ในหน้าเว็บจริง)
const room: Room = { id: 1, name: 'Meeting 1', building: 'A', floor: '3', capacity: 10, status: 'active' }
// เวลาปัจจุบันที่ test กำหนดเอง: 20 ธ.ค. 07:00 เวลาไทย ทุกช่องของวันนั้นยังไม่ผ่าน
const now = new Date('2026-12-20T07:00:00+07:00')

describe('ScheduleGrid', () => {
  it('ช่องที่ถูกจองแสดงว่าไม่ว่าง และกดไม่ได้', () => {
    // จอง 09:00–10:00 เวลาไทย = 02:00–03:00 UTC
    const bookings = [{ id: 1, room_id: 1, start_time: '2026-12-20T02:00:00Z', end_time: '2026-12-20T03:00:00Z' }]
    render(<ScheduleGrid date="2026-12-20" rooms={[room]} bookings={bookings} onSelectSlot={() => {}} now={now} />)

    // ตารางมี 2 แบบ (จอใหญ่/มือถือ) จึงเจอช่องละ 2 ตัว
    const booked = screen.getAllByLabelText('Meeting 1 เวลา 09:30 ไม่ว่าง')
    expect(booked).toHaveLength(2)
    expect(booked[0].tagName).not.toBe('BUTTON')
  })

  it('กดช่องว่างแล้วส่งห้อง วันที่ และเวลาเริ่มออกไป', () => {
    const onSelectSlot = vi.fn()
    render(<ScheduleGrid date="2026-12-20" rooms={[room]} bookings={[]} onSelectSlot={onSelectSlot} now={now} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'Meeting 1 เวลา 10:00 ว่าง กดเพื่อจอง' })[0])
    expect(onSelectSlot).toHaveBeenCalledWith({ roomId: 1, date: '2026-12-20', startTime: '10:00' })
  })
})
