import { useState } from 'react'
import type { FormEvent } from 'react'
import type { Room } from '../../api/types.ts'
import { Button } from '../ui/Button.tsx'
import { SelectField, TextField } from '../ui/Field.tsx'
import { Icon } from '../ui/Icon.tsx'
import { CLOSE_TIME, OPEN_TIME } from '../../lib/datetime.ts'

// ค่าจากฟอร์มเป็น string ทั้งหมด หน้า booking.tsx เป็นคนตรวจด้วย zod และแปลงเวลาเป็น ISO ก่อนส่ง POST /bookings
export type BookingFormValues = {
  roomId: string
  title: string
  attendees: string
  date: string // "2026-12-20"
  startTime: string // "09:00"
  endTime: string // "10:00"
}

type BookingFormProps = {
  rooms: Room[]
  // ค่าเริ่มต้น เช่น มาจากหน้าค้นหาหรือตาราง (กรอกให้อัตโนมัติ)
  defaultValues: BookingFormValues
  errors?: Partial<Record<keyof BookingFormValues, string>>
  // error รวมของฟอร์ม เช่น "มีคนจองห้องนี้ตัดหน้า..." จาก getErrorMessage()
  formError?: string
  isSubmitting?: boolean
  onSubmit: (values: BookingFormValues) => void
}

export function BookingForm({
  rooms,
  defaultValues,
  errors = {},
  formError,
  isSubmitting = false,
  onSubmit,
}: BookingFormProps) {
  const [values, setValues] = useState(defaultValues)
  // ให้เลือกได้เฉพาะห้องที่เปิดใช้งาน
  const activeRooms = rooms.filter((room) => room.status === 'active')
  // ห้องที่เลือกอยู่ (ค่าจาก <select> เป็น string จึงเทียบกับ String(id))
  const selectedRoom = activeRooms.find((room) => String(room.id) === values.roomId)

  function update(key: keyof BookingFormValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSubmit(values)
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5 rounded-card bg-white p-6 ring-1 ring-ink-100">
      {formError && (
        <p role="alert" className="rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-100">
          {formError}
        </p>
      )}

      <SelectField
        label="ห้องประชุม"
        value={values.roomId}
        onChange={(e) => update('roomId', e.target.value)}
        error={errors.roomId}
      >
        <option value="" disabled>
          เลือกห้อง
        </option>
        {/* <option> จัดหน้าตาไม่ได้ จึงใส่แค่ชื่อ + อาคาร (มีห้องชื่อซ้ำกันคนละอาคาร เช่น Meeting 1) */}
        {activeRooms.map((room) => (
          <option key={room.id} value={room.id}>
            {room.name} (อาคาร {room.building})
          </option>
        ))}
      </SelectField>

      {/* รายละเอียดห้องที่เลือก แยกออกมาเรียงแนวนอนใต้ช่องเลือก */}
      {selectedRoom && (
        <ul aria-label="รายละเอียดห้องที่เลือก" className="-mt-2 flex flex-wrap gap-2 text-sm text-ink-700">
          <li className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5">
            <Icon name="apartment" className="text-lg text-brand-700" />
            อาคาร {selectedRoom.building}
          </li>
          <li className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5">
            <Icon name="stairs" className="text-lg text-brand-700" />
            ชั้น {selectedRoom.floor}
          </li>
          <li className="flex items-center gap-1.5 rounded-full bg-brand-50 px-3 py-1.5">
            <Icon name="group" className="text-lg text-brand-700" />
            รองรับ {selectedRoom.capacity} คน
          </li>
        </ul>
      )}

      <TextField
        label="หัวข้อการประชุม"
        value={values.title}
        maxLength={200}
        onChange={(e) => update('title', e.target.value)}
        error={errors.title}
      />

      <TextField
        label="จำนวนผู้เข้าร่วม"
        type="number"
        min={1}
        inputMode="numeric"
        value={values.attendees}
        onChange={(e) => update('attendees', e.target.value)}
        error={errors.attendees}
      />

      {/* มือถือ: วันที่เต็มแถว เวลาเริ่ม/จบอยู่ข้างกัน · จอใหญ่: 3 ช่องในแถวเดียว */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
        <div className="col-span-2 sm:col-span-1">
          <TextField
            label="วันที่"
            type="date"
            value={values.date}
            onChange={(e) => update('date', e.target.value)}
            error={errors.date}
          />
        </div>
        <TextField
          label="เวลาเริ่ม"
          type="time"
          step={1800}
          value={values.startTime}
          onChange={(e) => update('startTime', e.target.value)}
          error={errors.startTime}
        />
        <TextField
          label="เวลาจบ"
          type="time"
          step={1800}
          value={values.endTime}
          onChange={(e) => update('endTime', e.target.value)}
          error={errors.endTime}
        />
      </div>

      <p className="text-sm text-ink-500">
        จองได้ช่วง {OPEN_TIME}–{CLOSE_TIME} น. ครั้งละ 30 นาทีถึง 4 ชั่วโมง และล่วงหน้าไม่เกิน 30 วัน
      </p>

      {/* ปิดปุ่มระหว่างรอ กันกดซ้ำ (โน้ต F00 ข้อ 5) */}
      <Button type="submit" disabled={isSubmitting} className="sm:self-end">
        {isSubmitting ? 'กำลังจอง...' : 'ยืนยันการจอง'}
      </Button>
    </form>
  )
}
