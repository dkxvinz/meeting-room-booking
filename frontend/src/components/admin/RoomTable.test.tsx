import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Room } from '../../api/types.ts'
import { RoomTable } from './RoomTable.tsx'

// ข้อมูลสำหรับ test เท่านั้น
const rooms: Room[] = [
  { id: 1, name: 'Meeting 1', building: 'A', floor: '3', capacity: 20, status: 'active' },
  { id: 4, name: 'Meeting 4', building: 'D', floor: '2', capacity: 40, status: 'inactive' },
]

describe('RoomTable', () => {
  it('ทุกห้องมีสวิตช์สถานะที่บอกว่าเปิด/ปิดอยู่ และปุ่มแก้ไข', () => {
    render(<RoomTable rooms={rooms} onEdit={() => {}} onToggleStatus={() => {}} />)

    // ตาราง 2 แบบ (จอใหญ่/มือถือ) → อย่างละ 2 ตัว
    const on = screen.getAllByRole('switch', { name: 'สถานะ Meeting 1' })
    const off = screen.getAllByRole('switch', { name: 'สถานะ Meeting 4' })
    expect(on).toHaveLength(2)
    expect(on[0]).toHaveAttribute('aria-checked', 'true')
    expect(off[0]).toHaveAttribute('aria-checked', 'false')
    expect(screen.getAllByRole('button', { name: 'แก้ไข Meeting 4' })).toHaveLength(2)
  })

  it('กดสวิตช์/แก้ไข → ส่งห้องนั้นออกไป (ยังไม่เปลี่ยนสถานะเอง ให้หน้าถามยืนยันก่อน)', () => {
    const onEdit = vi.fn()
    const onToggleStatus = vi.fn()
    render(<RoomTable rooms={rooms} onEdit={onEdit} onToggleStatus={onToggleStatus} />)

    fireEvent.click(screen.getAllByRole('button', { name: 'แก้ไข Meeting 4' })[0])
    fireEvent.click(screen.getAllByRole('switch', { name: 'สถานะ Meeting 1' })[0])

    expect(onEdit).toHaveBeenCalledWith(rooms[1])
    expect(onToggleStatus).toHaveBeenCalledWith(rooms[0])
    expect(screen.getAllByRole('switch', { name: 'สถานะ Meeting 1' })[0]).toHaveAttribute('aria-checked', 'true')
  })
})
