import { keepPreviousData, skipToken, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { cancelBooking, createBooking, getMyBookings, getSchedule, type MyBookingsParams } from '../api/bookings.ts'
import type { BookingInput } from '../api/types.ts'
import { useCurrentUser } from './useCurrentUser.ts'

// ตารางการใช้ห้อง: ข้อมูลเหมือนกันทุกคน ไม่ต้องใส่ userId ใน key
export function useSchedule(from: string, to: string) {
  return useQuery({
    queryKey: ['bookings', 'schedule', from, to],
    queryFn: () => getSchedule(from, to),
  })
}

// การจองของฉัน: ข้อมูลต่างกันตามผู้ใช้ จึงต้องมี userId ใน key
// ไม่งั้นสลับผู้ใช้แล้วจะเห็น cache ของคนเก่า
export function useMyBookings(params: MyBookingsParams) {
  const { userId } = useCurrentUser()
  return useQuery({
    queryKey: ['bookings', 'me', userId, params],
    queryFn: userId === null ? skipToken : () => getMyBookings(params),
    // ระหว่างโหลดหน้าถัดไป แสดงหน้าเดิมค้างไว้ ไม่กระพริบเป็นหน้าว่าง
    placeholderData: keepPreviousData,
  })
}

// จองหรือยกเลิกแล้ว: ตาราง, การจองของฉัน, และห้องว่าง เปลี่ยนหมด ต้องโหลดใหม่
function useInvalidateAfterBookingChange() {
  const queryClient = useQueryClient()
  return () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: ['bookings'] }),
      queryClient.invalidateQueries({ queryKey: ['rooms', 'available'] }),
    ])
}

export function useCreateBooking() {
  const invalidate = useInvalidateAfterBookingChange()
  return useMutation({
    mutationFn: (input: BookingInput) => createBooking(input),
    onSuccess: invalidate,
  })
}

export function useCancelBooking() {
  const invalidate = useInvalidateAfterBookingChange()
  return useMutation({
    mutationFn: (id: number) => cancelBooking(id),
    onSuccess: invalidate,
  })
}
