import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { ConfirmDialog } from './ConfirmDialog.tsx'

describe('ConfirmDialog', () => {
  it('ระหว่างรอ API ปิดปุ่มยืนยัน กันกดซ้ำ', () => {
    const onConfirm = vi.fn()
    render(
      <ConfirmDialog
        open
        title="ยกเลิกการจอง"
        description="ต้องการยกเลิกใช่ไหม"
        confirmLabel="ยกเลิกการจอง"
        isPending
        onConfirm={onConfirm}
        onCancel={() => {}}
      />,
    )

    const button = screen.getByRole('button', { name: 'กำลังดำเนินการ...', hidden: true })
    expect(button).toBeDisabled()
    fireEvent.click(button)
    expect(onConfirm).not.toHaveBeenCalled()
  })

  it('แสดงข้อความ error จาก API ในป๊อปอัป', () => {
    render(
      <ConfirmDialog
        open
        title="ยกเลิกการจอง"
        description="ต้องการยกเลิกใช่ไหม"
        confirmLabel="ยกเลิกการจอง"
        error="ยกเลิกไม่ได้ เพราะการประชุมเริ่มไปแล้ว"
        onConfirm={() => {}}
        onCancel={() => {}}
      />,
    )

    expect(screen.getByRole('alert', { hidden: true })).toHaveTextContent('ยกเลิกไม่ได้ เพราะการประชุมเริ่มไปแล้ว')
  })
})
