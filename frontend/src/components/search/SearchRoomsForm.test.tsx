import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Room } from '../../api/types.ts'
import { AvailableRoomList } from './RoomCard.tsx'
import { SearchRoomsForm } from './SearchRoomsForm.tsx'

const empty = { date: '', startTime: '', endTime: '', attendees: '' }

describe('SearchRoomsForm', () => {
  it('กรอกแล้วกดค้นหา → ส่งค่าที่กรอกออกไป (เป็น string ตามที่ input ให้)', () => {
    const onSubmit = vi.fn()
    render(<SearchRoomsForm defaultValues={empty} onSubmit={onSubmit} />)

    fireEvent.change(screen.getByLabelText('วันที่'), { target: { value: '2026-12-20' } })
    fireEvent.change(screen.getByLabelText('เวลาเริ่ม'), { target: { value: '09:00' } })
    fireEvent.change(screen.getByLabelText('เวลาจบ'), { target: { value: '10:00' } })
    fireEvent.change(screen.getByLabelText('จำนวนผู้เข้าร่วม'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'ค้นหา' }))

    expect(onSubmit).toHaveBeenCalledWith({ date: '2026-12-20', startTime: '09:00', endTime: '10:00', attendees: '5' })
  })

  it('แสดง error ใต้ช่องที่ผิด และปิดปุ่มระหว่างค้นหา', () => {
    render(
      <SearchRoomsForm
        defaultValues={empty}
        errors={{ endTime: 'เวลาจบต้องอยู่หลังเวลาเริ่ม' }}
        isSubmitting
        onSubmit={() => {}}
      />,
    )

    expect(screen.getByLabelText('เวลาจบ')).toHaveAttribute('aria-invalid', 'true')
    expect(screen.getByText('เวลาจบต้องอยู่หลังเวลาเริ่ม')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'กำลังค้นหา...' })).toBeDisabled()
  })
})

describe('AvailableRoomList', () => {
  // ข้อมูลสำหรับ test เท่านั้น
  const rooms: Room[] = [
    { id: 1, name: 'Meeting 1', building: 'A', floor: '3', capacity: 20, status: 'active' },
    { id: 5, name: 'Meeting 1', building: 'E', floor: '1', capacity: 30, status: 'active' },
  ]

  it('การ์ดแต่ละห้องแสดงอาคาร ชั้น ความจุ เรียงทีละบรรทัด', () => {
    render(<AvailableRoomList rooms={rooms} onBook={() => {}} />)

    const cards = screen.getAllByRole('article')
    expect(cards).toHaveLength(2)
    // textContent มีชื่อไอคอนติดมาด้วย (ฟอนต์ไอคอนใช้คำ เช่น "apartment") จึงเช็กแค่ว่าลงท้ายด้วยข้อความ
    const lines = within(cards[1]).getAllByRole('listitem')
    expect(lines).toHaveLength(3)
    expect(lines[0].textContent).toMatch(/อาคาร E$/)
    expect(lines[1].textContent).toMatch(/ชั้น 1$/)
    expect(lines[2].textContent).toMatch(/รองรับ 30 คน$/)
  })

  it('กด "จองห้องนี้" → ส่งห้องของการ์ดใบนั้นออกไป (ห้องชื่อซ้ำก็ไม่สลับกัน)', () => {
    const onBook = vi.fn()
    render(<AvailableRoomList rooms={rooms} onBook={onBook} />)

    fireEvent.click(within(screen.getAllByRole('article')[1]).getByRole('button', { name: /จองห้องนี้/ }))
    expect(onBook).toHaveBeenCalledWith(rooms[1])
  })
})
