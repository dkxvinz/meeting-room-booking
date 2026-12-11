import type { Room, ScheduleBooking } from '../../api/types.ts'
import { CLOSE_TIME, OPEN_TIME, timeToMinutes } from '../../lib/datetime.ts'

// ช่องเวลาตามเวลาทำการ (OPEN_TIME–CLOSE_TIME ใน lib/datetime.ts) ทีละ 30 นาที
// 08:00–20:00 = 24 ช่อง ช่องสุดท้ายคือ 19:30
const SLOT_MINUTES = 30
const DAY_START = timeToMinutes(OPEN_TIME)
const DAY_END = timeToMinutes(CLOSE_TIME)

const SLOT_TIMES = Array.from({ length: (DAY_END - DAY_START) / SLOT_MINUTES }, (_, i) => {
  const minutes = DAY_START + i * SLOT_MINUTES
  const hh = String(Math.floor(minutes / 60)).padStart(2, '0')
  const mm = String(minutes % 60).padStart(2, '0')
  return `${hh}:${mm}`
})

export type SlotSelection = {
  roomId: number
  date: string // "2026-12-20"
  startTime: string // "09:30"
}

type ScheduleGridProps = {
  date: string // วันที่แสดง "YYYY-MM-DD" (เวลาไทย)
  rooms: Room[]
  bookings: ScheduleBooking[]
  onSelectSlot: (slot: SlotSelection) => void
  // เวลาปัจจุบัน ใช้ปิดช่องที่ผ่านไปแล้ว (ส่งเข้ามาได้เพื่อให้ test ควบคุมเวลาได้)
  now?: Date
}

type SlotState = 'free' | 'booked' | 'past' | 'inactive'

// ช่องนี้ว่างไหม: ชนกับการจองไหนหรือเปล่า ใช้เงื่อนไขเดียวกับ backend (start < slotEnd AND end > slotStart)
function getSlotState(room: Room, date: string, time: string, bookings: ScheduleBooking[], now: Date): SlotState {
  if (room.status === 'inactive') return 'inactive'
  const slotStart = new Date(`${date}T${time}:00+07:00`)
  const slotEnd = new Date(slotStart.getTime() + SLOT_MINUTES * 60 * 1000)
  if (slotStart <= now) return 'past'
  const booked = bookings.some(
    (b) => b.room_id === room.id && new Date(b.start_time) < slotEnd && new Date(b.end_time) > slotStart,
  )
  return booked ? 'booked' : 'free'
}

const stateLabel: Record<SlotState, string> = {
  free: 'ว่าง กดเพื่อจอง',
  booked: 'ไม่ว่าง',
  past: 'ผ่านไปแล้ว',
  inactive: 'ห้องปิดใช้งาน',
}

const stateClass: Record<SlotState, string> = {
  // สีพาสเทล: ว่าง = เขียว, ไม่ว่าง = แดง, ผ่านไปแล้ว/ปิดใช้งาน = เทา
  // ตัวอักษรใช้เฉดเข้มของสีเดียวกัน ให้อ่านออกบนพื้นอ่อน (ช่องบนมือถือมีข้อความ)
  free: 'bg-green-100 text-green-800 hover:bg-green-200 ring-1 ring-green-200',
  booked: 'bg-red-100 text-red-800 ring-1 ring-red-200',
  past: 'bg-gray-100 text-gray-500 ring-1 ring-gray-200',
  inactive: 'bg-gray-100 text-gray-500 ring-1 ring-gray-200',
}

type SlotProps = {
  room: Room
  time: string
  state: SlotState
  onSelect: () => void
  className?: string
}

// ช่องว่างเป็น <button> (กด/ใช้คีย์บอร์ดได้) ช่องอื่นเป็น <div> ธรรมดา
function Slot({ room, time, state, onSelect, className = '' }: SlotProps) {
  const label = `${room.name} เวลา ${time} ${stateLabel[state]}`
  if (state === 'free') {
    return (
      <button type="button" onClick={onSelect} aria-label={label} title={label} className={`${stateClass.free} ${className}`}>
        {time}
      </button>
    )
  }
  return (
    <div role="img" aria-label={label} title={label} className={`${stateClass[state]} ${className}`}>
      {time}
    </div>
  )
}

function Legend() {
  const items: { state: SlotState; text: string }[] = [
    { state: 'free', text: 'ว่าง' },
    { state: 'booked', text: 'ไม่ว่าง' },
    { state: 'past', text: 'ผ่านไปแล้ว / ปิดใช้งาน' },
  ]
  return (
    <ul className="flex flex-wrap gap-4 text-sm text-ink-500">
      {items.map((item) => (
        <li key={item.state} className="flex items-center gap-2">
          <span className={`inline-block size-4 rounded ${stateClass[item.state]}`} />
          {item.text}
        </li>
      ))}
    </ul>
  )
}

export function ScheduleGrid({ date, rooms, bookings, onSelectSlot, now = new Date() }: ScheduleGridProps) {
  return (
    <div className="flex flex-col gap-4">
      <Legend />

      {/* จอใหญ่: ตาราง ห้อง × เวลา เลื่อนซ้ายขวาได้ */}
      <div className="hidden overflow-x-auto rounded-card bg-white ring-1 ring-ink-100 md:block">
        <table className="border-separate border-spacing-1 p-2 text-xs">
          <caption className="sr-only">ตารางการใช้ห้องวันที่ {date}</caption>
          <thead>
            <tr>
              <th scope="col" className="sticky left-0 z-[1] min-w-40 bg-white px-2 text-left text-sm">
                ห้อง
              </th>
              {SLOT_TIMES.map((time) => (
                <th key={time} scope="col" className="min-w-12 font-medium text-ink-500">
                  {time}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rooms.map((room) => (
              <tr key={room.id}>
                {/* py-2: เว้นบนล่าง ไม่ให้ชื่อห้องติดกับแถวถัดไป (ช่องเวลาอยู่กลางแถวเอง) */}
                <th scope="row" className="sticky left-0 z-[1] bg-white px-2 py-2 text-left text-sm font-medium">
                  {room.name}
                  <span className="block text-xs font-normal text-ink-500">
                    อาคาร {room.building} · {room.capacity} คน
                  </span>
                </th>
                {SLOT_TIMES.map((time) => (
                  <td key={time}>
                    <Slot
                      room={room}
                      time={time}
                      state={getSlotState(room, date, time, bookings, now)}
                      onSelect={() => onSelectSlot({ roomId: room.id, date, startTime: time })}
                      className="block h-9 w-full rounded-lg text-[0px]"
                    />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* มือถือ: การ์ดทีละห้อง ช่องเวลาเรียงต่อกันแล้วขึ้นบรรทัดใหม่ */}
      <ul className="flex flex-col gap-4 md:hidden">
        {rooms.map((room) => (
          <li key={room.id} className="rounded-card bg-white p-4 ring-1 ring-ink-100">
            <h3 className="font-semibold">{room.name}</h3>
            <p className="mb-4 text-sm text-ink-500">
              อาคาร {room.building} · ชั้น {room.floor} · {room.capacity} คน
            </p>
            <div className="grid grid-cols-4 gap-1.5">
              {SLOT_TIMES.map((time) => (
                <Slot
                  key={time}
                  room={room}
                  time={time}
                  state={getSlotState(room, date, time, bookings, now)}
                  onSelect={() => onSelectSlot({ roomId: room.id, date, startTime: time })}
                  className="rounded-xl py-2 text-center text-xs font-medium"
                />
              ))}
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
