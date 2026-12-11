import { fireEvent, render, screen, within } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import type { Room } from '../../api/types.ts'
import { BookingForm, type BookingFormValues } from './BookingForm.tsx'

// ข้อมูลสำหรับ test เท่านั้น
const rooms: Room[] = [
  { id: 1, name: 'Meeting 1', building: 'A', floor: '3', capacity: 20, status: 'active' },
  { id: 2, name: 'Meeting 2', building: 'B', floor: '5', capacity: 8, status: 'active' },
  { id: 3, name: 'ห้องปิด', building: 'C', floor: '1', capacity: 4, status: 'inactive' },
]

const emptyValues: BookingFormValues = { roomId: '', title: '', attendees: '', date: '', startTime: '', endTime: '' }

function renderForm(props: Partial<Parameters<typeof BookingForm>[0]> = {}) {
  const onSubmit = vi.fn()
  render(<BookingForm rooms={rooms} defaultValues={emptyValues} onSubmit={onSubmit} {...props} />)
  return onSubmit
}

describe('BookingForm', () => {
  it('ให้เลือกได้เฉพาะห้องที่เปิดใช้งาน', () => {
    renderForm()
    const select = screen.getByLabelText('ห้องประชุม')
    expect(within(select).getByRole('option', { name: 'Meeting 1 (อาคาร A)' })).toBeInTheDocument()
    expect(within(select).queryByRole('option', { name: /ห้องปิด/ })).not.toBeInTheDocument()
  })

  it('ยังไม่เลือกห้อง → ไม่แสดงรายละเอียดห้อง · เลือกแล้วแสดงอาคาร ชั้น ความจุ', () => {
    renderForm()
    expect(screen.queryByRole('list', { name: 'รายละเอียดห้องที่เลือก' })).not.toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('ห้องประชุม'), { target: { value: '2' } })

    const details = screen.getByRole('list', { name: 'รายละเอียดห้องที่เลือก' })
    expect(within(details).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      expect.stringContaining('อาคาร B'),
      expect.stringContaining('ชั้น 5'),
      expect.stringContaining('รองรับ 8 คน'),
    ])
  })

  it('ค่าเริ่มต้นจาก URL ถูกกรอกให้ และกดยืนยันแล้วส่งค่าทั้งหมดออกไป', () => {
    const defaults = { ...emptyValues, roomId: '1', date: '2026-12-20', startTime: '09:00', endTime: '10:00' }
    const onSubmit = renderForm({ defaultValues: defaults })

    fireEvent.change(screen.getByLabelText('หัวข้อการประชุม'), { target: { value: 'ประชุมทีม' } })
    fireEvent.change(screen.getByLabelText('จำนวนผู้เข้าร่วม'), { target: { value: '6' } })
    fireEvent.click(screen.getByRole('button', { name: 'ยืนยันการจอง' }))

    expect(onSubmit).toHaveBeenCalledWith({ ...defaults, title: 'ประชุมทีม', attendees: '6' })
  })

  it('แสดง error ใต้ช่อง และ error รวมจาก API', () => {
    renderForm({ errors: { title: 'กรุณากรอกหัวข้อการประชุม' }, formError: 'มีคนจองห้องนี้แล้ว' })

    expect(screen.getByLabelText('หัวข้อการประชุม')).toHaveAccessibleDescription('กรุณากรอกหัวข้อการประชุม')
    expect(screen.getByRole('alert')).toHaveTextContent('มีคนจองห้องนี้แล้ว')
  })

  it('ระหว่างส่ง ปุ่มถูกปิดและเปลี่ยนข้อความ (กันกดซ้ำ)', () => {
    renderForm({ isSubmitting: true })
    expect(screen.getByRole('button', { name: 'กำลังจอง...' })).toBeDisabled()
  })
})
