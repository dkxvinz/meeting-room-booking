import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { Pagination } from './Pagination.tsx'
import { EmptyState, ErrorState, LoadingState } from './States.tsx'
import { BookingStatusBadge, RoomStatusBadge } from './StatusBadge.tsx'

describe('Pagination', () => {
  it('หน้าแรก: ปุ่มก่อนหน้าถูกปิด · คำนวณจำนวนหน้าจาก total', () => {
    render(<Pagination page={1} pageSize={10} total={25} onPageChange={() => {}} />)

    expect(screen.getByText('หน้า 1 / 3')).toBeInTheDocument()
    expect(screen.getByText('ทั้งหมด 25 รายการ')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'หน้าก่อนหน้า' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'หน้าถัดไป' })).toBeEnabled()
  })

  it('หน้าสุดท้าย: ปุ่มถัดไปถูกปิด · กดก่อนหน้าได้หน้าลดลง 1', () => {
    const onPageChange = vi.fn()
    render(<Pagination page={3} pageSize={10} total={25} onPageChange={onPageChange} />)

    expect(screen.getByRole('button', { name: 'หน้าถัดไป' })).toBeDisabled()
    fireEvent.click(screen.getByRole('button', { name: 'หน้าก่อนหน้า' }))
    expect(onPageChange).toHaveBeenCalledWith(2)
  })

  it('ไม่มีข้อมูลเลย ยังแสดงเป็น 1 หน้า (ไม่ใช่ 0)', () => {
    render(<Pagination page={1} pageSize={10} total={0} onPageChange={() => {}} />)
    expect(screen.getByText('หน้า 1 / 1')).toBeInTheDocument()
  })
})

describe('States', () => {
  it('LoadingState ประกาศให้โปรแกรมอ่านหน้าจอรู้ (role=status)', () => {
    render(<LoadingState label="กำลังค้นหาห้องว่าง..." />)
    expect(screen.getByRole('status')).toHaveTextContent('กำลังค้นหาห้องว่าง...')
  })

  it('EmptyState แสดงหัวข้อและคำอธิบาย', () => {
    render(<EmptyState title="ยังไม่มีการจอง" description="จองห้องได้จากหน้าค้นหา" />)
    expect(screen.getByText('ยังไม่มีการจอง')).toBeInTheDocument()
    expect(screen.getByText('จองห้องได้จากหน้าค้นหา')).toBeInTheDocument()
  })

  it('ErrorState: role=alert และปุ่มลองใหม่เรียก onRetry · ไม่ส่ง onRetry = ไม่มีปุ่ม', () => {
    const onRetry = vi.fn()
    const { rerender } = render(<ErrorState message="ระบบขัดข้อง" onRetry={onRetry} />)

    expect(screen.getByRole('alert')).toHaveTextContent('ระบบขัดข้อง')
    fireEvent.click(screen.getByRole('button', { name: /ลองใหม่/ }))
    expect(onRetry).toHaveBeenCalledTimes(1)

    rerender(<ErrorState message="ระบบขัดข้อง" />)
    expect(screen.queryByRole('button')).not.toBeInTheDocument()
  })
})

describe('StatusBadge', () => {
  it('แปลสถานะเป็นภาษาไทย', () => {
    render(
      <>
        <BookingStatusBadge status="active" />
        <BookingStatusBadge status="cancelled" />
        <RoomStatusBadge status="active" />
        <RoomStatusBadge status="inactive" />
      </>,
    )
    for (const text of ['ยืนยันแล้ว', 'ยกเลิกแล้ว', 'เปิดใช้งาน', 'ปิดใช้งาน']) {
      expect(screen.getByText(text)).toBeInTheDocument()
    }
  })
})
