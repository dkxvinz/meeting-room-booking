import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, it, vi } from 'vitest'
import { DateStrip } from './DateStrip.tsx'

// คืนฟังก์ชันปลอมไว้เช็กว่าถูกเรียกด้วยค่าอะไร
function renderStrip(dates: { startDate?: string; value?: string } = {}) {
  const handlers = { onChange: vi.fn(), onShift: vi.fn(), onPick: vi.fn() }
  render(<DateStrip startDate="2026-12-14" value="2026-12-16" {...dates} {...handlers} />)
  return handlers
}

describe('DateStrip', () => {
  it('แสดง 7 วันเริ่มจาก startDate และบอกว่าวันไหนถูกเลือก', () => {
    renderStrip()

    expect(screen.getByRole('button', { name: '2026-12-14' })).toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026-12-20' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: '2026-12-21' })).not.toBeInTheDocument()
    expect(screen.getByRole('button', { name: '2026-12-16' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '2026-12-15' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('แสดงชื่อเดือนของวันที่เลือก', () => {
    renderStrip({ startDate: '2026-12-28', value: '2027-01-02' })
    expect(screen.getByText('มกราคม 2570')).toBeInTheDocument()
  })

  it('กดวันในแถบ → onChange วันนั้น', () => {
    const props = renderStrip()
    fireEvent.click(screen.getByRole('button', { name: '2026-12-18' }))
    expect(props.onChange).toHaveBeenCalledWith('2026-12-18')
  })

  it('ลูกศรเลื่อนทีละ 7 วัน', () => {
    const props = renderStrip()
    fireEvent.click(screen.getByRole('button', { name: 'สัปดาห์ถัดไป' }))
    fireEvent.click(screen.getByRole('button', { name: 'สัปดาห์ก่อนหน้า' }))
    expect(props.onShift.mock.calls).toEqual([[7], [-7]])
  })

  it('เลือกวันจากปฏิทิน → onPick วันนั้น · ล้างค่าในช่องไม่ทำอะไร', () => {
    const props = renderStrip()
    const picker = screen.getByLabelText('เลือกวันที่จากปฏิทิน')

    fireEvent.change(picker, { target: { value: '2027-01-05' } })
    expect(props.onPick).toHaveBeenCalledWith('2027-01-05')

    fireEvent.change(picker, { target: { value: '' } })
    expect(props.onPick).toHaveBeenCalledTimes(1)
  })

  it('ปุ่ม "เลือกวันที่" เปิดปฏิทินของ browser ด้วย showPicker()', () => {
    const showPicker = vi.fn()
    // jsdom ไม่มี showPicker จึงใส่ของปลอมให้เฉพาะ test นี้
    HTMLInputElement.prototype.showPicker = showPicker
    try {
      renderStrip()
      fireEvent.click(screen.getByRole('button', { name: 'เลือกวันที่' }))
      expect(showPicker).toHaveBeenCalledTimes(1)
    } finally {
      // @ts-expect-error ลบของปลอมออก ไม่ให้ test อื่นเห็น
      delete HTMLInputElement.prototype.showPicker
    }
  })
})
