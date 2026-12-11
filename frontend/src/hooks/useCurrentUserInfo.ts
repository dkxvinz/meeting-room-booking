import type { User } from '../api/types.ts'
import { useCurrentUser } from './useCurrentUser.ts'
import { useUsers } from './useUsers.ts'

// ข้อมูลเต็มของผู้ใช้ที่เลือก (ชื่อ, role) จาก id ที่เก็บไว้ + รายชื่อจาก API
// useUsers ใช้ cache ร่วมกัน เรียกกี่ที่ก็ยิง request ครั้งเดียว
export function useCurrentUserInfo(): { user: User | undefined; isAdmin: boolean } {
  const { userId } = useCurrentUser()
  const users = useUsers()
  const user = users.data?.find((u) => u.id === userId)
  return { user, isAdmin: user?.role === 'admin' }
}
