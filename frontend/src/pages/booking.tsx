import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { getErrorMessage } from '../api/errors.ts'
import { BookingForm, type BookingFormValues } from '../components/booking/BookingForm.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { ErrorState, LoadingState } from '../components/ui/States.tsx'
import { useCreateBooking } from '../hooks/useBookings.ts'
import { useRooms } from '../hooks/useRooms.ts'
import { CLOSE_TIME, addMinutesToTime, thaiDateTimeToIso } from '../lib/datetime.ts'
import { createBookingSchema, toFieldErrors } from '../lib/schemas.ts'

type FieldErrors = Partial<Record<keyof BookingFormValues, string>>

// ค่าเริ่มต้นจาก URL: มาจากหน้าค้นหา (?room_id&date&start&end&attendees) หรือจากตาราง (?room_id&date&start)
function readDefaults(searchParams: URLSearchParams): BookingFormValues {
  const startTime = searchParams.get('start') ?? ''
  // มาจากตาราง (มีแค่เวลาเริ่ม) → เติมเวลาจบให้ 1 ชั่วโมง แต่ไม่เกินเวลาปิด (เริ่ม 19:30 → จบ 20:00)
  const endTime = searchParams.get('end') ?? (startTime ? defaultEndTime(startTime) : '')
  return {
    roomId: searchParams.get('room_id') ?? '',
    title: '',
    attendees: searchParams.get('attendees') ?? '',
    date: searchParams.get('date') ?? '',
    startTime,
    endTime,
  }
}

function defaultEndTime(startTime: string): string {
  const oneHourLater = addMinutesToTime(startTime, 60)
  // "HH:MM" เทียบแบบ string ได้ · "" = เลยเที่ยงคืน ก็ใช้เวลาปิดแทน
  return oneHourLater === '' || oneHourLater > CLOSE_TIME ? CLOSE_TIME : oneHourLater
}

export function BookingPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const rooms = useRooms()
  const createBooking = useCreateBooking()
  const [errors, setErrors] = useState<FieldErrors>({})

  function handleSubmit(values: BookingFormValues) {
    // สร้าง schema ตอนกด: ใช้เวลาปัจจุบันจริง และรู้ความจุของห้องที่เลือก
    const result = createBookingSchema(rooms.data ?? []).safeParse(values)
    if (!result.success) {
      setErrors(toFieldErrors<keyof BookingFormValues>(result.error))
      return
    }
    setErrors({})
    const { roomId, title, attendees, date, startTime, endTime } = result.data
    createBooking.mutate(
      {
        room_id: roomId,
        title,
        attendees,
        start_time: thaiDateTimeToIso(date, startTime),
        end_time: thaiDateTimeToIso(date, endTime),
      },
      // สำเร็จ → ไปหน้าการจองของฉัน พร้อมข้อความแจ้ง (ส่งผ่าน state ไม่ใส่ใน URL)
      { onSuccess: () => navigate('/my-bookings', { state: { notice: 'จองห้องสำเร็จ' } }) },
    )
  }

  function renderContent() {
    if (rooms.isPending) {
      return <LoadingState label="กำลังโหลดรายชื่อห้อง..." />
    }
    if (rooms.isError) {
      return <ErrorState message={getErrorMessage(rooms.error)} onRetry={() => rooms.refetch()} />
    }
    return (
      <BookingForm
        rooms={rooms.data}
        defaultValues={readDefaults(searchParams)}
        errors={errors}
        // error จาก API เช่น ROOM_NOT_AVAILABLE แปลเป็นภาษาไทยที่ errors.ts
        formError={createBooking.isError ? getErrorMessage(createBooking.error) : undefined}
        isSubmitting={createBooking.isPending}
        onSubmit={handleSubmit}
      />
    )
  }

  return (
    <>
      <PageHeader title="จองห้องประชุม" />
      {renderContent()}
    </>
  )
}
