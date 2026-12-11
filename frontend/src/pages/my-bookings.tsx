import { useState } from 'react'
import { useLocation, useSearchParams } from 'react-router'
import { getErrorMessage } from '../api/errors.ts'
import type { MyBookingsParams } from '../api/bookings.ts'
import type { Booking } from '../api/types.ts'
import { BookingFilters, type BookingFilterValues } from '../components/my-bookings/BookingFilters.tsx'
import { BookingList } from '../components/my-bookings/BookingList.tsx'
import { ConfirmDialog } from '../components/ui/ConfirmDialog.tsx'
import { PageHeader } from '../components/ui/PageHeader.tsx'
import { Pagination } from '../components/ui/Pagination.tsx'
import { EmptyState, ErrorState, LoadingState } from '../components/ui/States.tsx'
import { useCancelBooking, useMyBookings } from '../hooks/useBookings.ts'
import { useRooms } from '../hooks/useRooms.ts'
import { addDays, thaiDateTimeToIso } from '../lib/datetime.ts'
import { bookingFilterSchema } from '../lib/schemas.ts'

const PAGE_SIZE = 10

// ตัวกรองและเลขหน้าเก็บใน URL (?from=&to=&page=)
function readPage(searchParams: URLSearchParams): number {
  const page = Number(searchParams.get('page'))
  return Number.isInteger(page) && page >= 1 ? page : 1
}

// วันที่ไทย → ช่วงเวลา ISO ที่ API ต้องการ (to = เที่ยงคืนของวันถัดไป เพื่อรวมทั้งวันสุดท้าย)
function toApiParams(filters: BookingFilterValues, page: number): MyBookingsParams {
  return {
    from: filters.from ? thaiDateTimeToIso(filters.from, '00:00') : undefined,
    to: filters.to ? thaiDateTimeToIso(addDays(filters.to, 1), '00:00') : undefined,
    page,
    pageSize: PAGE_SIZE,
  }
}

// ข้อความที่หน้าจองส่งมาทาง navigate(..., { state }) · state เป็นอะไรก็ได้ ต้องเช็กก่อนใช้
function readNotice(state: unknown): string | null {
  if (typeof state === 'object' && state !== null && 'notice' in state && typeof state.notice === 'string') {
    return state.notice
  }
  return null
}

export function MyBookingsPage() {
  const location = useLocation()
  const [searchParams, setSearchParams] = useSearchParams()
  const [cancelTarget, setCancelTarget] = useState<Booking | null>(null)
  const [filterError, setFilterError] = useState<string>()
  const [notice, setNotice] = useState(readNotice(location.state))

  const filters: BookingFilterValues = { from: searchParams.get('from') ?? '', to: searchParams.get('to') ?? '' }
  const page = readPage(searchParams)
  const bookings = useMyBookings(toApiParams(filters, page))
  const rooms = useRooms() // ใช้หาชื่อห้องจาก room_id
  const cancelBooking = useCancelBooking()

  function applyFilters(next: BookingFilterValues) {
    const result = bookingFilterSchema.safeParse(next)
    if (!result.success) {
      setFilterError(result.error.issues[0].message)
      return
    }
    setFilterError(undefined)
    // เปลี่ยนตัวกรองแล้วกลับไปหน้า 1 · ใส่เฉพาะค่าที่มี
    const params = new URLSearchParams()
    if (next.from) params.set('from', next.from)
    if (next.to) params.set('to', next.to)
    setSearchParams(params)
  }

  function changePage(next: number) {
    const params = new URLSearchParams(searchParams)
    params.set('page', String(next))
    setSearchParams(params)
  }

  function closeCancelDialog() {
    setCancelTarget(null)
    cancelBooking.reset() // ล้าง error ของครั้งก่อน
  }

  function renderList() {
    if (bookings.isPending) {
      return <LoadingState label="กำลังโหลดการจอง..." />
    }
    if (bookings.isError) {
      return <ErrorState message={getErrorMessage(bookings.error)} onRetry={() => bookings.refetch()} />
    }
    const { data, meta } = bookings.data
    if (data.length === 0) {
      return <EmptyState title="ยังไม่มีการจอง" description="จองห้องได้จากหน้าค้นหาหรือตารางการใช้ห้อง" />
    }
    return (
      <>
        <BookingList bookings={data} rooms={rooms.data ?? []} onCancel={setCancelTarget} />
        <Pagination page={meta.page} pageSize={meta.page_size} total={meta.total} onPageChange={changePage} />
      </>
    )
  }

  return (
    <>
      <PageHeader title="การจองของฉัน" />

      {notice && (
        <p role="status" className="mb-4 rounded-2xl bg-brand-50 px-4 py-3 text-sm text-brand-800 ring-1 ring-brand-100">
          {notice}
        </p>
      )}

      <BookingFilters
        // key เปลี่ยนเมื่อ URL เปลี่ยน → ช่องกรองแสดงค่าตาม URL
        key={`${filters.from}|${filters.to}`}
        values={filters}
        error={filterError}
        onApply={applyFilters}
      />
      <div className="mt-6 flex flex-col gap-4">{renderList()}</div>

      <ConfirmDialog
        open={cancelTarget !== null}
        title="ยกเลิกการจอง"
        description={`ต้องการยกเลิกประชุม "${cancelTarget?.title ?? ''}" ใช่หรือไม่`}
        confirmLabel="ยกเลิกการจอง"
        isPending={cancelBooking.isPending}
        error={cancelBooking.isError ? getErrorMessage(cancelBooking.error) : undefined}
        onCancel={closeCancelDialog}
        onConfirm={() => {
          if (cancelTarget === null) return
          cancelBooking.mutate(cancelTarget.id, {
            onSuccess: () => {
              closeCancelDialog()
              setNotice('ยกเลิกการจองแล้ว')
            },
          })
        }}
      />
    </>
  )
}
