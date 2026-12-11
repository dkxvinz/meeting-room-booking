import { skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import {
  createRoom,
  deactivateRoom,
  getAvailableRooms,
  getRooms,
  updateRoom,
  type AvailableRoomsParams,
} from '../api/rooms.ts'
import type { RoomInput } from '../api/types.ts'

// queryKey ของห้องทุกตัวขึ้นต้นด้วย 'rooms' → invalidate ['rooms'] ครั้งเดียวโหลดใหม่ทั้งหมด

export function useRooms() {
  return useQuery({ queryKey: ['rooms'], queryFn: getRooms })
}

// params = null แปลว่ายังไม่ได้กดค้นหา → skipToken บอก TanStack Query ว่ายังไม่ต้องดึง
// ใส่ params ใน queryKey เพราะค้นเวลาต่างกันได้ผลต่างกัน (เป็นคนละ cache)
export function useAvailableRooms(params: AvailableRoomsParams | null) {
  return useQuery({
    queryKey: ['rooms', 'available', params],
    queryFn: params ? () => getAvailableRooms(params) : skipToken,
  })
}

export function useCreateRoom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: RoomInput) => createRoom(input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rooms'] }),
  })
}

export function useUpdateRoom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: number; input: RoomInput }) => updateRoom(id, input),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rooms'] }),
  })
}

export function useDeactivateRoom() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deactivateRoom(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['rooms'] }),
  })
}
