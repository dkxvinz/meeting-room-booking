import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it, vi } from 'vitest'
import type { User } from '../../api/types.ts'
import { MobileNav } from './MobileNav.tsx'
import { UserPicker } from './UserPicker.tsx'
import { NAV_ITEMS, visibleNavItems } from './navItems.ts'

describe('navItems', () => {
  it('พนักงานไม่เห็นเมนูของ admin', () => {
    expect(visibleNavItems(false).map((item) => item.to)).toEqual(['/search', '/schedule', '/my-bookings'])
    expect(visibleNavItems(true)).toHaveLength(NAV_ITEMS.length)
  })

  it('ชื่อสั้นต้องเป็นส่วนหนึ่งของชื่อเต็ม (สั่งงานด้วยเสียงด้วยคำที่เห็นบนจอได้)', () => {
    for (const item of NAV_ITEMS) {
      expect(item.label).toContain(item.shortLabel)
    }
  })
})

describe('MobileNav', () => {
  it('ทุกปุ่มมีชื่อสั้นที่มองเห็น และชื่อเต็มสำหรับโปรแกรมอ่านหน้าจอ', () => {
    render(
      <MemoryRouter>
        <MobileNav isAdmin />
      </MemoryRouter>,
    )

    for (const item of NAV_ITEMS) {
      const link = screen.getByRole('link', { name: item.label })
      expect(link).toHaveTextContent(item.shortLabel)
      expect(link).toHaveAttribute('href', item.to)
    }
  })

  it('เมนูของหน้าปัจจุบันถูกทำเครื่องหมาย (aria-current)', () => {
    render(
      <MemoryRouter initialEntries={['/schedule']}>
        <MobileNav isAdmin={false} />
      </MemoryRouter>,
    )

    expect(screen.getByRole('link', { name: 'ตารางการใช้ห้อง' })).toHaveAttribute('aria-current', 'page')
    expect(screen.getByRole('link', { name: 'ค้นหาห้องว่าง' })).not.toHaveAttribute('aria-current')
    expect(screen.queryByRole('link', { name: 'จัดการห้อง' })).not.toBeInTheDocument()
  })
})

describe('UserPicker', () => {
  // ข้อมูลสำหรับ test เท่านั้น
  const users: User[] = [
    { id: 1, name: 'Somchai', role: 'employee' },
    { id: 5, name: 'Admin1', role: 'admin' },
  ]

  it('ยังไม่เลือกใคร → มีตัวเลือก "เลือกผู้ใช้" และไม่มีป้าย role', () => {
    render(<UserPicker users={users} currentUserId={null} onChange={() => {}} />)

    expect(screen.getByLabelText('ผู้ใช้งาน')).toHaveDisplayValue('เลือกผู้ใช้')
    expect(screen.queryByText('พนักงาน')).not.toBeInTheDocument()
  })

  it('แสดงป้าย role ของคนที่เลือก', () => {
    render(<UserPicker users={users} currentUserId={5} onChange={() => {}} />)
    expect(screen.getByText('ผู้ดูแล')).toBeInTheDocument()
  })

  it('เปลี่ยนผู้ใช้ → ส่ง id เป็นตัวเลข', () => {
    const onChange = vi.fn()
    render(<UserPicker users={users} currentUserId={1} onChange={onChange} />)

    fireEvent.change(screen.getByLabelText('ผู้ใช้งาน'), { target: { value: '5' } })
    expect(onChange).toHaveBeenCalledWith(5)
  })

  it('ปิดได้ระหว่างโหลดรายชื่อ', () => {
    render(<UserPicker users={[]} currentUserId={null} onChange={() => {}} disabled />)
    expect(screen.getByLabelText('ผู้ใช้งาน')).toBeDisabled()
  })
})
