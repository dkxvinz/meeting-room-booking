import { apiClient } from './client'
import type { ApiResponse, Booking, BookingInput, PaginatedResponse, ScheduleBooking } from './types'

export type MyBookingsParams = {
  from?: string // ISO, ไม่ส่ง = ไม่กรอง
  to?: string
  page: number
  pageSize: number
}

// GET /api/v1/bookings?from&to → การจองที่ active ของทุกห้อง (ช่วงไม่เกิน 7 วัน)
export async function getSchedule(from: string, to: string): Promise<ScheduleBooking[]> {
  const query = new URLSearchParams({ from, to })
  const res = await apiClient.get<ApiResponse<ScheduleBooking[]>>(`/bookings?${query}`)
  return res.data
}

// GET /api/v1/bookings/me → การจองของผู้ใช้ปัจจุบัน แบบแบ่งหน้า (คืน data + meta)
export async function getMyBookings(params: MyBookingsParams): Promise<PaginatedResponse<Booking>> {
  const query = new URLSearchParams({
    page: String(params.page),
    page_size: String(params.pageSize),
  })
  // ใส่เฉพาะตัวกรองที่มีค่า
  if (params.from) query.set('from', params.from)
  if (params.to) query.set('to', params.to)
  return apiClient.get<PaginatedResponse<Booking>>(`/bookings/me?${query}`)
}

// POST /api/v1/bookings → จองห้อง (ผู้เรียกเป็นเจ้าของ)
export async function createBooking(input: BookingInput): Promise<Booking> {
  const res = await apiClient.post<ApiResponse<Booking>>('/bookings', input)
  return res.data
}

// POST /api/v1/bookings/:id/cancel → 204 ไม่มี body
export async function cancelBooking(id: number): Promise<void> {
  await apiClient.post<void>(`/bookings/${id}/cancel`)
}
