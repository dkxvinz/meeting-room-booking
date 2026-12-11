import { apiClient } from './client'
import type { ApiResponse, Room, RoomInput } from './types'

export type AvailableRoomsParams = {
  start: string // ISO เช่น '2026-12-20T02:00:00.000Z'
  end: string
  attendees: number
}

// GET /api/v1/rooms → ห้องทั้งหมด รวมห้องที่ปิดใช้งาน
export async function getRooms(): Promise<Room[]> {
  const res = await apiClient.get<ApiResponse<Room[]>>('/rooms')
  return res.data
}

// GET /api/v1/rooms/available → ห้องที่ว่างและจุคนได้ในช่วงเวลานั้น
export async function getAvailableRooms(params: AvailableRoomsParams): Promise<Room[]> {
  // URLSearchParams แปลงอักขระพิเศษให้เอง เช่น + ใน +07:00 เป็น %2B
  const query = new URLSearchParams({
    start: params.start,
    end: params.end,
    attendees: String(params.attendees),
  })
  const res = await apiClient.get<ApiResponse<Room[]>>(`/rooms/available?${query}`)
  return res.data
}

// POST /api/v1/rooms (admin)
export async function createRoom(input: RoomInput): Promise<Room> {
  const res = await apiClient.post<ApiResponse<Room>>('/rooms', input)
  return res.data
}

// PATCH /api/v1/rooms/:id (admin)
export async function updateRoom(id: number, input: RoomInput): Promise<Room> {
  const res = await apiClient.patch<ApiResponse<Room>>(`/rooms/${id}`, input)
  return res.data
}

// POST /api/v1/rooms/:id/deactivate (admin)
export async function deactivateRoom(id: number): Promise<Room> {
  const res = await apiClient.post<ApiResponse<Room>>(`/rooms/${id}/deactivate`)
  return res.data
}
