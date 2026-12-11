import type { Booking, Room } from '../../api/types.ts'
import { formatThaiDate, formatThaiTime } from '../format.ts'
import { Button } from '../ui/Button.tsx'
import { BookingStatusBadge } from '../ui/StatusBadge.tsx'

type BookingListProps = {
  bookings: Booking[]
  // ใช้หาชื่อห้องจาก room_id (Booking มีแค่ room_id)
  rooms: Room[]
  // กดยกเลิก: คุณเปิด ConfirmDialog ก่อนแล้วค่อยเรียก API
  onCancel: (booking: Booking) => void
  now?: Date
}

// ยกเลิกได้เฉพาะการจองที่ยัง active และยังไม่ถึงเวลาเริ่ม (ตรงกับกฎ backend)
function canCancel(booking: Booking, now: Date): boolean {
  return booking.status === 'active' && new Date(booking.start_time) > now
}

export function BookingList({ bookings, rooms, onCancel, now = new Date() }: BookingListProps) {
  const roomName = (id: number) => rooms.find((room) => room.id === id)?.name ?? `ห้อง #${id}`

  return (
    <>
      {/* จอใหญ่: ตาราง */}
      <div className="hidden overflow-hidden rounded-card bg-white ring-1 ring-ink-100 md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink-50 text-ink-500">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">หัวข้อ</th>
              <th scope="col" className="px-5 py-3 font-medium">ห้อง</th>
              <th scope="col" className="px-5 py-3 font-medium">วันที่</th>
              <th scope="col" className="px-5 py-3 font-medium">เวลา</th>
              <th scope="col" className="px-5 py-3 font-medium">ผู้เข้าร่วม</th>
              <th scope="col" className="px-5 py-3 font-medium">สถานะ</th>
              <th scope="col" className="px-5 py-3"><span className="sr-only">การจัดการ</span></th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td className="px-5 py-4 font-medium">{booking.title}</td>
                <td className="px-5 py-4">{roomName(booking.room_id)}</td>
                <td className="px-5 py-4">{formatThaiDate(booking.start_time)}</td>
                <td className="px-5 py-4">
                  {formatThaiTime(booking.start_time)}–{formatThaiTime(booking.end_time)}
                </td>
                <td className="px-5 py-4">{booking.attendees} คน</td>
                <td className="px-5 py-4"><BookingStatusBadge status={booking.status} /></td>
                <td className="px-5 py-4 text-right">
                  {canCancel(booking, now) && (
                    <Button variant="danger-soft" size="sm" onClick={() => onCancel(booking)}>ยกเลิก</Button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* มือถือ: การ์ด */}
      <ul className="flex flex-col gap-3 md:hidden">
        {bookings.map((booking) => (
          <li key={booking.id} className="flex flex-col gap-2 rounded-card bg-white p-5 ring-1 ring-ink-100">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">{booking.title}</h3>
              <BookingStatusBadge status={booking.status} />
            </div>
            <p className="text-sm text-ink-700">{roomName(booking.room_id)}</p>
            <p className="text-sm text-ink-500">
              {formatThaiDate(booking.start_time)} · {formatThaiTime(booking.start_time)}–
              {formatThaiTime(booking.end_time)} · {booking.attendees} คน
            </p>
            {canCancel(booking, now) && (
              <Button variant="danger-soft" size="sm" onClick={() => onCancel(booking)} className="mt-1 self-start">
                ยกเลิกการจอง
              </Button>
            )}
          </li>
        ))}
      </ul>
    </>
  )
}
