import { NavLink } from 'react-router'
import { Icon } from '../ui/Icon.tsx'
import { visibleNavItems } from './navItems.ts'

// เมนูแบบแคปซูลลอยอยู่ล่างจอ แสดงเฉพาะจอเล็ก (md:hidden)
// หน้าที่ใช้ต้องเว้นที่ด้านล่าง (เช่น pb-28) ไม่ให้เมนูบังเนื้อหา
export function MobileNav({ isAdmin }: { isAdmin: boolean }) {
  return (
    <nav aria-label="เมนูหลัก" className="fixed inset-x-0 bottom-4 z-10 flex justify-center md:hidden">
      <ul className="flex items-center gap-1 rounded-full bg-ink-900 p-1.5 shadow-lg">
        {visibleNavItems(isAdmin).map((item) => (
          <li key={item.to}>
            {/* ไอคอนอย่างเดียวคนดูไม่รู้ว่าคือปุ่มอะไร จึงมีชื่อสั้นใต้ไอคอนเสมอ
                aria-label = ชื่อเต็มให้โปรแกรมอ่านหน้าจอ · title = ชื่อเต็มตอนชี้เมาส์ */}
            <NavLink
              to={item.to}
              aria-label={item.label}
              title={item.label}
              className={({ isActive }) =>
                `flex h-14 min-w-16 flex-col items-center justify-center gap-0.5 rounded-full px-3 transition-colors ${
                  isActive ? 'bg-white text-ink-900' : 'text-white hover:bg-ink-700'
                }`
              }
            >
              <Icon name={item.icon} className="text-xl" />
              <span className="text-[11px] leading-none whitespace-nowrap">{item.shortLabel}</span>
            </NavLink>
          </li>
        ))}
      </ul>
    </nav>
  )
}
