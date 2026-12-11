import type { Room } from '../../api/types.ts'
import { Button } from '../ui/Button.tsx'
import { Icon } from '../ui/Icon.tsx'
import { Switch } from '../ui/Switch.tsx'

type RoomTableProps = {
  rooms: Room[]
  onEdit: (room: Room) => void
  // กดสวิตช์สถานะ: หน้า admin-rooms เปิดป๊อปอัปยืนยันก่อน แล้วค่อยเรียก API (เปิดหรือปิดตามสถานะเดิม)
  onToggleStatus: (room: Room) => void
}

// สวิตช์ + คำบอกสถานะข้าง ๆ (ไม่ใช้สีอย่างเดียว คนตาบอดสีก็อ่านได้)
function StatusSwitch({ room, onToggle }: { room: Room; onToggle: (room: Room) => void }) {
  const active = room.status === 'active'
  return (
    <div className="flex items-center gap-2">
      <Switch checked={active} label={`สถานะ ${room.name}`} onChange={() => onToggle(room)} />
      <span className={`text-sm ${active ? 'text-brand-700' : 'text-ink-500'}`}>
        {active ? 'เปิดใช้งาน' : 'ปิดใช้งาน'}
      </span>
    </div>
  )
}

export function RoomTable({ rooms, onEdit, onToggleStatus }: RoomTableProps) {
  return (
    <>
      {/* จอใหญ่: ตาราง · ปุ่มแก้ไขมีคอลัมน์ของตัวเอง จึงอยู่ตำแหน่งเดิมทุกแถว */}
      <div className="hidden overflow-hidden rounded-card bg-white ring-1 ring-ink-100 md:block">
        <table className="w-full text-left text-sm">
          <thead className="bg-ink-50 text-ink-500">
            <tr>
              <th scope="col" className="px-5 py-3 font-medium">ชื่อห้อง</th>
              <th scope="col" className="px-5 py-3 font-medium">อาคาร</th>
              <th scope="col" className="px-5 py-3 font-medium">ชั้น</th>
              <th scope="col" className="px-5 py-3 font-medium">ความจุ</th>
              <th scope="col" className="px-5 py-3 font-medium">สถานะ</th>
              <th scope="col" className="w-px px-5 py-3 text-right font-medium">แก้ไข</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {rooms.map((room) => (
              <tr key={room.id}>
                <td className="px-5 py-4 font-medium">{room.name}</td>
                <td className="px-5 py-4">{room.building}</td>
                <td className="px-5 py-4">{room.floor}</td>
                <td className="px-5 py-4">{room.capacity} คน</td>
                <td className="px-5 py-4">
                  <StatusSwitch room={room} onToggle={onToggleStatus} />
                </td>
                <td className="px-5 py-4 text-right">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => onEdit(room)}
                    aria-label={`แก้ไข ${room.name}`}
                  >
                    <Icon name="edit" className="text-base" />
                    แก้ไข
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* มือถือ: การ์ด สวิตช์อยู่มุมขวาบน ปุ่มแก้ไขอยู่ล่าง */}
      <ul className="flex flex-col gap-3 md:hidden">
        {rooms.map((room) => (
          <li key={room.id} className="flex flex-col gap-2 rounded-card bg-white p-5 ring-1 ring-ink-100">
            <div className="flex items-start justify-between gap-3">
              <h3 className="font-semibold">{room.name}</h3>
              <StatusSwitch room={room} onToggle={onToggleStatus} />
            </div>
            <p className="text-sm text-ink-500">
              อาคาร {room.building} · ชั้น {room.floor} · {room.capacity} คน
            </p>
            <div className="mt-1">
              <Button variant="secondary" size="sm" onClick={() => onEdit(room)} aria-label={`แก้ไข ${room.name}`}>
                <Icon name="edit" className="text-base" />
                แก้ไข
              </Button>
            </div>
          </li>
        ))}
      </ul>
    </>
  )
}
