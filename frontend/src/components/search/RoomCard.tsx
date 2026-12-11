import type { Room } from '../../api/types.ts'
import { Button } from '../ui/Button.tsx'
import { Icon } from '../ui/Icon.tsx'

type RoomCardProps = {
  room: Room
  onBook: (room: Room) => void
}

// การ์ดห้องว่าง 1 ห้องในผลค้นหา
export function RoomCard({ room, onBook }: RoomCardProps) {
  return (
    <article className="flex flex-col overflow-hidden rounded-card bg-white ring-1 ring-ink-100">
      {/* แถบสีด้านบนแทนรูปห้อง (backend ไม่มีรูป) */}
      {/* เตี้ยแค่ h-12 พอเป็นสีประจำการ์ด ไม่กินที่ข้อมูลห้อง */}
      <div className="grid h-12 place-items-center bg-gradient-to-br from-brand-600 to-brand-900 text-white">
        <Icon name="meeting_room" className="text-2xl" />
      </div>
      <div className="flex flex-1 flex-col gap-3 p-5">
        <h3 className="text-lg font-semibold">{room.name}</h3>
        {/* เรียงแนวตั้ง บรรทัดละ 1 ข้อมูล อ่านไล่ลงมาง่ายกว่าป้ายที่ตัดบรรทัดเอง */}
        <ul className="flex flex-col gap-2 text-sm text-ink-700">
          <li className="flex items-center gap-2">
            <Icon name="apartment" className="text-lg text-brand-700" />
            อาคาร {room.building}
          </li>
          <li className="flex items-center gap-2">
            <Icon name="stairs" className="text-lg text-brand-700" />
            ชั้น {room.floor}
          </li>
          <li className="flex items-center gap-2">
            <Icon name="group" className="text-lg text-brand-700" />
            รองรับ {room.capacity} คน
          </li>
        </ul>
        <Button onClick={() => onBook(room)} className="mt-auto">
          จองห้องนี้
          <Icon name="arrow_forward" className="text-lg" />
        </Button>
      </div>
    </article>
  )
}

type AvailableRoomListProps = {
  rooms: Room[]
  onBook: (room: Room) => void
}

// รายการการ์ด: 1 คอลัมน์บนมือถือ, 2-3 คอลัมน์บนจอใหญ่
export function AvailableRoomList({ rooms, onBook }: AvailableRoomListProps) {
  return (
    <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {rooms.map((room) => (
        <li key={room.id}>
          <RoomCard room={room} onBook={onBook} />
        </li>
      ))}
    </ul>
  )
}
