// รายการเมนู: แก้ path ตรงนี้ให้ตรงกับ <Route path> ที่คุณตั้งใน App.tsx
export type NavItem = {
  to: string
  label: string
  // ชื่อสั้นสำหรับเมนูล่างจอบนมือถือ (ที่แคบ) ต้องเป็นส่วนหนึ่งของ label
  shortLabel: string
  icon: string
  adminOnly?: boolean
}

export const NAV_ITEMS: NavItem[] = [
  { to: '/search', label: 'ค้นหาห้องว่าง', shortLabel: 'ค้นหา', icon: 'search' },
  { to: '/schedule', label: 'ตารางการใช้ห้อง', shortLabel: 'ตาราง', icon: 'calendar_month' },
  { to: '/my-bookings', label: 'การจองของฉัน', shortLabel: 'การจอง', icon: 'event_note' },
  { to: '/admin/rooms', label: 'จัดการห้อง', shortLabel: 'จัดการห้อง', icon: 'meeting_room', adminOnly: true },
]

// ซ่อนเมนู admin ถ้าผู้ใช้ไม่ใช่ admin (แค่ช่วยให้ใช้ง่าย backend ยังเป็นคนตัดสินสิทธิ์)
export function visibleNavItems(isAdmin: boolean): NavItem[] {
  return NAV_ITEMS.filter((item) => isAdmin || !item.adminOnly)
}
