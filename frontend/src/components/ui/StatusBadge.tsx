import type { BookingStatus, RoomStatus } from '../../api/types.ts'

const badgeBase = 'inline-flex items-center rounded-full px-3 py-1 text-xs font-medium'

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  return status === 'active' ? (
    <span className={`${badgeBase} bg-brand-100 text-brand-800`}>ยืนยันแล้ว</span>
  ) : (
    <span className={`${badgeBase} bg-ink-100 text-ink-500`}>ยกเลิกแล้ว</span>
  )
}

export function RoomStatusBadge({ status }: { status: RoomStatus }) {
  return status === 'active' ? (
    <span className={`${badgeBase} bg-brand-100 text-brand-800`}>เปิดใช้งาน</span>
  ) : (
    <span className={`${badgeBase} bg-ink-100 text-ink-500`}>ปิดใช้งาน</span>
  )
}
