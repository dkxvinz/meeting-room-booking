import { Link } from 'react-router'
import { Icon } from '../ui/Icon.tsx'
import { visibleNavItems } from '../layout/navItems.ts'

const descriptions: Record<string, string> = {
  '/search': 'ระบุวันเวลาและจำนวนคน แล้วดูว่าห้องไหนว่าง',
  '/schedule': 'ดูว่าแต่ละห้องถูกจองช่วงไหนบ้างในวันเดียว',
  '/my-bookings': 'ดูและยกเลิกการจองของคุณ',
  '/admin/rooms': 'เพิ่ม แก้ไข และปิดใช้งานห้องประชุม',
}

type HomeOverviewProps = {
  userName: string | null
  isAdmin: boolean
}

export function HomeOverview({ userName, isAdmin }: HomeOverviewProps) {
  return (
    <div className="flex flex-col gap-6">
      <section className="rounded-card bg-brand-800 px-6 py-10 text-white sm:px-10">
        <p className="text-brand-200">{userName ? `สวัสดี ${userName}` : 'สวัสดี'}</p>
        <h1 className="mt-2 text-3xl font-bold sm:text-4xl">จองห้องประชุมได้ในไม่กี่ขั้นตอน</h1>
        <Link
          to="/search"
          className="mt-6 inline-flex items-center gap-2 rounded-full bg-white px-5 py-2.5 text-sm font-medium text-ink-900 hover:bg-brand-50"
        >
          เริ่มค้นหาห้องว่าง
          <Icon name="arrow_forward" className="text-lg" />
        </Link>
      </section>

      <ul className="grid gap-4 sm:grid-cols-2">
        {visibleNavItems(isAdmin).map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              className="flex h-full items-start gap-4 rounded-card bg-white p-5 ring-1 ring-ink-100 transition hover:ring-brand-200"
            >
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-brand-50 text-brand-700">
                <Icon name={item.icon} />
              </span>
              <span>
                <span className="block font-semibold">{item.label}</span>
                <span className="mt-1 block text-sm text-ink-500">{descriptions[item.to]}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  )
}
