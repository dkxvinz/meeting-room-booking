import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../ui/Button.tsx'
import { TextField } from '../ui/Field.tsx'
import { Icon } from '../ui/Icon.tsx'

// ค่าจากฟอร์มเป็น string ทั้งหมด (แบบที่ <input> ให้มา) คุณแปลง/ตรวจด้วย zod ฝั่งคุณ
export type SearchRoomsValues = {
  date: string // "2026-12-20"
  startTime: string // "09:00"
  endTime: string // "10:00"
  attendees: string // "5"
}

type SearchRoomsFormProps = {
  defaultValues: SearchRoomsValues
  // error ของแต่ละช่อง เช่น { endTime: "เวลาจบต้องหลังเวลาเริ่ม" }
  errors?: Partial<Record<keyof SearchRoomsValues, string>>
  isSubmitting?: boolean
  onSubmit: (values: SearchRoomsValues) => void
}

export function SearchRoomsForm({ defaultValues, errors = {}, isSubmitting = false, onSubmit }: SearchRoomsFormProps) {
  const [values, setValues] = useState(defaultValues)

  // ฟังก์ชันเดียวใช้กับทุกช่อง: แก้เฉพาะ key ที่ส่งมา
  function update(key: keyof SearchRoomsValues, value: string) {
    setValues((prev) => ({ ...prev, [key]: value }))
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault() // กันไม่ให้ browser โหลดหน้าใหม่
    onSubmit(values)
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      // 2 คอลัมน์ตั้งแต่มือถือ: เวลาเริ่ม/จบอยู่ข้างกัน ส่วนวันที่และจำนวนคนเต็มแถว (จอใหญ่เรียงแถวเดียว)
      className="grid grid-cols-2 gap-4 rounded-card bg-white p-5 ring-1 ring-ink-100 lg:grid-cols-[1.2fr_1fr_1fr_1fr_auto] lg:items-start"
    >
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
      <div className="col-span-2 sm:col-span-1">
        <TextField
          label="จำนวนผู้เข้าร่วม"
          type="number"
          min={1}
          inputMode="numeric"
          value={values.attendees}
          onChange={(e) => update('attendees', e.target.value)}
          error={errors.attendees}
        />
      </div>
      {/* items-start: ข้อความ error ใต้ช่องไม่ดันช่องให้ขึ้น · ปุ่มเว้นบนเท่าความสูง label (20px + ช่องว่าง 6px) ให้ตรงกับช่องกรอก */}
      <Button type="submit" disabled={isSubmitting} className="col-span-2 lg:col-span-1 lg:mt-[1.625rem]">
        <Icon name="search" className="text-lg" />
        {isSubmitting ? 'กำลังค้นหา...' : 'ค้นหา'}
      </Button>
    </form>
  )
}
