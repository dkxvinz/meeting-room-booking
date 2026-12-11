import { useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router'
import { getErrorMessage } from '../api/errors.ts'
import { DateStrip } from '../components/schedule/DateStrip.tsx'
import { ScheduleGrid } from '../components/schedule/ScheduleGrid.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.tsx'
import { useSchedule } from '../hooks/useBookings.ts'
import { useRooms } from '../hooks/useRooms.ts'
import { CLOSE_TIME, OPEN_TIME, addDays, thaiDayRange, todayInThailand } from '../lib/datetime.ts'

// รูปแบบวันที่ที่รับจาก URL
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

export function SchedulePage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()

  // วันที่เลือกเก็บใน URL (?date=YYYY-MM-DD) ไม่มีหรือผิดรูปแบบ → วันนี้
  const dateParam = searchParams.get('date') ?? ''
  const date = DATE_PATTERN.test(dateParam) ? dateParam : todayInThailand()
  // วันแรกของแถบ 7 วัน เป็นแค่สถานะของการแสดงผล ไม่ต้องอยู่ใน URL
  const [weekStart, setWeekStart] = useState(date)

  const rooms = useRooms()
  const { from, to } = thaiDayRange(date)
  const bookings = useSchedule(from, to)

  function selectDate(next: string) {
    setSearchParams({ date: next })
  }

  function renderGrid() {
    if (rooms.isPending || bookings.isPending) {
      return <LoadingState label="กำลังโหลดตาราง..." />
    }
    if (rooms.isError || bookings.isError) {
      return (
        <ErrorState
          message={getErrorMessage(rooms.error ?? bookings.error)}
          onRetry={() => {
            rooms.refetch()
            bookings.refetch()
          }}
        />
      )
    }
    if (rooms.data.length === 0) {
      return <EmptyState title="ยังไม่มีห้องประชุม" description="ผู้ดูแลระบบต้องเพิ่มห้องก่อน" />
    }
    return (
      <ScheduleGrid
        date={date}
        rooms={rooms.data}
        bookings={bookings.data}
        onSelectSlot={(slot) =>
          navigate(`/booking?${new URLSearchParams({ room_id: String(slot.roomId), date: slot.date, start: slot.startTime })}`)
        }
      />
    )
  }

  return (
    <>
      <PageHeader title="ตารางการใช้ห้อง" description={`เวลา ${OPEN_TIME}–${CLOSE_TIME} น.`} />
      <div className="mb-6">
        <DateStrip
          startDate={weekStart}
          value={date}
          onChange={selectDate}
          onShift={(days) => {
            const next = addDays(weekStart, days)
            setWeekStart(next)
            selectDate(next)
          }}
          // เลือกจากปฏิทิน: เริ่มแถบ 7 วันใหม่ที่วันนั้น จะได้เห็นวันที่เลือกในแถบเสมอ
          onPick={(picked) => {
            setWeekStart(picked)
            selectDate(picked)
          }}
        />
      </div>
      {renderGrid()}
    </>
  )
}
