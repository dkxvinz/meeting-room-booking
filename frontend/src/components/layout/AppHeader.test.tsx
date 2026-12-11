import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { describe, expect, it } from 'vitest'
import { AppHeader } from './AppHeader.tsx'

// NavLink ต้องอยู่ใน Router: ใน test ใช้ MemoryRouter แทน BrowserRouter
function renderHeader(isAdmin: boolean) {
  render(
    <MemoryRouter>
      <AppHeader isAdmin={isAdmin} userPicker={null} />
    </MemoryRouter>,
  )
}

describe('AppHeader', () => {
  it('พนักงานไม่เห็นเมนูจัดการห้อง', () => {
    renderHeader(false)
    expect(screen.queryByRole('link', { name: /จัดการห้อง/ })).not.toBeInTheDocument()
    expect(screen.getByRole('link', { name: /การจองของฉัน/ })).toBeInTheDocument()
  })

  it('admin เห็นเมนูจัดการห้อง', () => {
    renderHeader(true)
    expect(screen.getByRole('link', { name: /จัดการห้อง/ })).toBeInTheDocument()
  })
})
