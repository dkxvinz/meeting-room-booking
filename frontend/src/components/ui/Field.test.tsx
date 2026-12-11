import { render, screen } from '@testing-library/react'
import { describe, expect, it } from 'vitest'
import { TextField } from './Field.tsx'

describe('TextField', () => {
  it('ผูก label กับช่องกรอก หาได้จากชื่อ label', () => {
    render(<TextField label="หัวข้อการประชุม" />)
    expect(screen.getByLabelText('หัวข้อการประชุม')).toBeInTheDocument()
  })

  it('แสดง error และบอกโปรแกรมอ่านหน้าจอว่าช่องนี้ไม่ถูกต้อง', () => {
    render(<TextField label="จำนวนผู้เข้าร่วม" error="ต้องมีอย่างน้อย 1 คน" />)
    const input = screen.getByLabelText('จำนวนผู้เข้าร่วม')
    expect(input).toHaveAttribute('aria-invalid', 'true')
    expect(input).toHaveAccessibleDescription('ต้องมีอย่างน้อย 1 คน')
  })
})
