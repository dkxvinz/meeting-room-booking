import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../ui/Button.tsx'
import { TextField } from '../ui/Field.tsx'

export type BookingFilterValues = {
  from: string // "2026-12-01" หรือ "" ถ้าไม่กรอง
  to: string
}

type BookingFiltersProps = {
  // ค่าปัจจุบัน (คุณอ่านมาจาก URL เช่น ?from=...&to=...)
  values: BookingFilterValues
  error?: string
  onApply: (values: BookingFilterValues) => void
}

export function BookingFilters({ values, error, onApply }: BookingFiltersProps) {
  const [draft, setDraft] = useState(values)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onApply(draft)
  }

  function handleClear() {
    const empty = { from: '', to: '' }
    setDraft(empty)
    onApply(empty)
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      className="grid gap-4 rounded-card bg-white p-5 ring-1 ring-ink-100 sm:grid-cols-[1fr_1fr_auto_auto] sm:items-start"
    >
      <TextField
        label="ตั้งแต่วันที่"
        type="date"
        value={draft.from}
        onChange={(e) => setDraft((prev) => ({ ...prev, from: e.target.value }))}
        error={error}
      />
      <TextField
        label="ถึงวันที่"
        type="date"
        value={draft.to}
        onChange={(e) => setDraft((prev) => ({ ...prev, to: e.target.value }))}
      />
      {/* items-start + เว้นบนเท่า label: error ใต้ช่องวันที่ไม่ทำให้ช่องโดดขึ้น */}
      <Button type="submit" className="sm:mt-[1.625rem]">
        กรอง
      </Button>
      <Button variant="ghost" onClick={handleClear} className="sm:mt-[1.625rem]">
        ล้างตัวกรอง
      </Button>
    </form>
  )
}
