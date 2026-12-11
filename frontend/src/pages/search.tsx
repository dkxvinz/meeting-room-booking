import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { getErrorMessage } from '../api/errors.ts'
import type { AvailableRoomsParams } from '../api/rooms.ts'
import { AvailableRoomList } from '../components/search/RoomCard.tsx'
import { SearchRoomsForm, type SearchRoomsValues } from '../components/search/SearchRoomsForm.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.tsx'
import { useAvailableRooms } from '../hooks/useRooms.ts'
import { thaiDateTimeToIso } from '../lib/datetime.ts'
import { searchSchema, toFieldErrors } from '../lib/schemas.ts'

type FieldErrors = Partial<Record<keyof SearchRoomsValues, string>>

// ค่าค้นหาเก็บใน URL (?date=&start=&end=&attendees=) กด refresh หรือส่งลิงก์ให้คนอื่นแล้วได้ผลเดิม
function readValues(searchParams: URLSearchParams): SearchRoomsValues {
  return {
    date: searchParams.get('date') ?? '',
    startTime: searchParams.get('start') ?? '',
    endTime: searchParams.get('end') ?? '',
    attendees: searchParams.get('attendees') ?? '',
  }
}

// ค่าใน URL ถูกต้องครบ → แปลงเป็นภาษาของ backend (ISO, number) · ไม่ครบ → null = ยังไม่ค้นหา
function toApiParams(values: SearchRoomsValues): AvailableRoomsParams | null {
  const result = searchSchema.safeParse(values)
  if (!result.success) {
    return null
  }
  const { date, startTime, endTime, attendees } = result.data
  return {
    start: thaiDateTimeToIso(date, startTime),
    end: thaiDateTimeToIso(date, endTime),
    attendees,
  }
}

export function SearchPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const [errors, setErrors] = useState<FieldErrors>({})

  const values = readValues(searchParams)
  const apiParams = toApiParams(values)
  const rooms = useAvailableRooms(apiParams)

  function handleSubmit(next: SearchRoomsValues) {
    const result = searchSchema.safeParse(next)
    if (!result.success) {
      setErrors(toFieldErrors<keyof SearchRoomsValues>(result.error))
      return
    }
    setErrors({})
    // เปลี่ยน URL → values เปลี่ยน → queryKey เปลี่ยน → TanStack Query ดึงผลใหม่เอง
    setSearchParams({ date: next.date, start: next.startTime, end: next.endTime, attendees: next.attendees })
  }

  function renderResult() {
    if (apiParams === null) {
      return <EmptyState title="ยังไม่มีผลการค้นหา" description="กรอกวันเวลาและจำนวนผู้เข้าร่วม แล้วกดค้นหา" />
    }
    if (rooms.isPending) {
      return <LoadingState label="กำลังค้นหาห้องว่าง..." />
    }
    if (rooms.isError) {
      return <ErrorState message={getErrorMessage(rooms.error)} onRetry={() => rooms.refetch()} />
    }
    if (rooms.data.length === 0) {
      return <EmptyState title="ไม่มีห้องว่างในช่วงเวลานี้" description="ลองเปลี่ยนเวลา หรือลดจำนวนผู้เข้าร่วม" />
    }
    return (
      <AvailableRoomList
        rooms={rooms.data}
        onBook={(room) => {
          // ส่งค่าที่ค้นหาไปกรอกฟอร์มจองให้อัตโนมัติ
          const query = new URLSearchParams({
            room_id: String(room.id),
            date: values.date,
            start: values.startTime,
            end: values.endTime,
            attendees: values.attendees,
          })
          navigate(`/booking?${query}`)
        }}
      />
    )
  }

  return (
    <>
      <PageHeader title="ค้นหาห้องว่าง" description="ระบุวันเวลาและจำนวนผู้เข้าร่วม" />
      <SearchRoomsForm
        // key เปลี่ยนเมื่อ URL เปลี่ยน (เช่น กด back) → ฟอร์มเริ่มใหม่จากค่าใน URL
        key={searchParams.toString()}
        defaultValues={values}
        errors={errors}
        isSubmitting={rooms.isFetching}
        onSubmit={handleSubmit}
      />
      <div className="mt-6">{renderResult()}</div>
    </>
  )
}
