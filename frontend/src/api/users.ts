import { apiClient } from './client'
import type { ApiResponse, User } from './types'

// GET /api/v1/users → รายชื่อผู้ใช้ทั้งหมด สำหรับตัวเลือกในส่วนหัว (ไม่ต้องส่ง X-User-ID)
export async function getUsers(): Promise<User[]> {
  const res = await apiClient.get<ApiResponse<User[]>>('/users')
  return res.data
}
