import { Link, NavLink } from 'react-router'
import type { ReactNode } from 'react'
import { Icon } from '../ui/Icon.tsx'
import { visibleNavItems } from './navItems.ts'

type AppHeaderProps = {
  isAdmin: boolean
  // ใส่ <UserPicker /> ที่ต่อข้อมูลแล้วเข้ามาตรงนี้
  userPicker: ReactNode
}

// ส่วนหัวทุกหน้า: ชื่อระบบ + เมนู (จอใหญ่) + ตัวเลือกผู้ใช้
// บนมือถือเมนูย้ายไปอยู่ที่ <MobileNav /> ด้านล่างจอ
export function AppHeader({ isAdmin, userPicker }: AppHeaderProps) {
  return (
    <header className="sticky top-0 z-10 border-b border-ink-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-6 py-3">
        <Link to="/" className="flex items-center gap-2 font-bold text-brand-800">
          <span className="grid size-9 place-items-center rounded-full bg-brand-700 text-white">
            <Icon name="meeting_room" className="text-xl" />
          </span>
          ระบบจองห้องประชุม
        </Link>

        <nav aria-label="เมนูหลัก" className="hidden md:block">
          <ul className="flex items-center gap-1">
            {visibleNavItems(isAdmin).map((item) => (
              <li key={item.to}>
                <NavLink
                  to={item.to}
                  // NavLink บอกได้ว่าลิงก์นี้คือหน้าปัจจุบันไหม (isActive)
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 rounded-full px-4 py-2 text-sm font-medium transition-colors ${
                      isActive ? 'bg-ink-900 text-white' : 'text-ink-700 hover:bg-ink-100'
                    }`
                  }
                >
                  <Icon name={item.icon} className="text-lg" />
                  {item.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        {userPicker}
      </div>
    </header>
  )
}
