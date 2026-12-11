import { createContext } from 'react'

export type CurrentUserContextValue = {
  // null = ยังไม่ได้เลือกผู้ใช้
  userId: number | null
  setUserId: (id: number) => void
}

// ช่องส่งข้อมูลผู้ใช้ปัจจุบันให้ทุก component ใต้ <CurrentUserProvider> ไม่ต้องส่ง props ต่อกันหลายชั้น
// ค่าเริ่มต้น null = ใช้นอก Provider (useCurrentUser จะแจ้ง error)
export const CurrentUserContext = createContext<CurrentUserContextValue | null>(null)
