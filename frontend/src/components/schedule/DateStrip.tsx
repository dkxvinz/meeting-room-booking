import { useRef } from 'react'
import { addDays, formatDayChip, formatThaiMonth } from '../format.ts'
import { Icon } from '../ui/Icon.tsx'

type DateStripProps = {
  // วันแรกที่แสดง "YYYY-MM-DD" (แสดงทั้งหมด 7 วัน)
  startDate: string
  // วันที่เลือกอยู่
  value: string
  onChange: (date: string) => void
  // เลื่อนไปสัปดาห์ก่อน/ถัดไป (-7 หรือ 7)
  onShift: (days: number) => void
  // เลือกวันจากปฏิทินป๊อปอัป (กระโดดไปวันไกล ๆ) หน้าจะเริ่มแถบใหม่ที่วันนั้น
  onPick: (date: string) => void
}

// แถบเลือกวันแบบปุ่มเรียงกัน 7 วัน + ปุ่มเปิดปฏิทินสำหรับวันไกล ๆ
export function DateStrip({ startDate, value, onChange, onShift, onPick }: DateStripProps) {
  const days = Array.from({ length: 7 }, (_, i) => addDays(startDate, i))
  const pickerRef = useRef<HTMLInputElement>(null)

  function openPicker() {
    const input = pickerRef.current
    if (!input) return
    // showPicker() เปิดปฏิทินของ browser เอง (ไม่ต้องใช้ library) ถ้า browser เก่าไม่มีหรือไม่ยอม ให้ focus ช่องแทน
    try {
      if (typeof input.showPicker === 'function') {
        input.showPicker()
        return
      }
    } catch {
      // บาง browser throw ถ้าเปิดไม่ได้ ใช้ focus แทน
    }
    input.focus()
  }

  return (
    <div className="flex flex-col gap-3">
      {/* แถวบน: เดือนที่กำลังดู + ปุ่มปฏิทิน (แยกแถว จะได้ไม่เบียดช่องวันบนมือถือ) */}
      <div className="flex items-center justify-between gap-2">
        <p className="font-semibold">{formatThaiMonth(value)}</p>
        <div className="relative">
          <button
            type="button"
            onClick={openPicker}
            className="flex items-center gap-2 rounded-full bg-white px-4 py-2 text-sm ring-1 ring-ink-200 hover:bg-ink-100"
          >
            <Icon name="calendar_month" className="text-lg" />
            เลือกวันที่
          </button>
          {/* ช่องวันที่ของ browser วางทับปุ่มแบบโปร่งใส นิ้ว/เมาส์จึงกดโดนช่องนี้ตรง ๆ
              iOS Safari เปิดปฏิทินให้เฉพาะตอนแตะช่องวันที่จริงเท่านั้น (สั่ง showPicker จากปุ่มอื่นไม่ได้ผล)
              desktop: คลิกแล้วเรียก showPicker ให้เปิดปฏิทินเลย · คีย์บอร์ดใช้ปุ่มด้านล่าง (tabIndex -1 ให้ Tab ข้ามช่องนี้) */}
          <input
            ref={pickerRef}
            type="date"
            value={value}
            tabIndex={-1}
            aria-label="เลือกวันที่จากปฏิทิน"
            onClick={openPicker}
            onChange={(e) => {
              if (e.target.value) onPick(e.target.value)
            }}
            className="absolute inset-0 h-full w-full cursor-pointer opacity-0"
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onShift(-7)}
          aria-label="สัปดาห์ก่อนหน้า"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-white ring-1 ring-ink-200 hover:bg-ink-100"
        >
          <Icon name="chevron_left" />
        </button>

        <ul className="grid flex-1 grid-cols-7 gap-1.5">
          {days.map((date) => {
            const { weekday, day } = formatDayChip(date)
            const selected = date === value
            return (
              <li key={date}>
                <button
                  type="button"
                  onClick={() => onChange(date)}
                  // aria-pressed บอกโปรแกรมอ่านหน้าจอว่าปุ่มนี้ถูกเลือกอยู่
                  aria-pressed={selected}
                  aria-label={date}
                  className={`flex w-full flex-col items-center rounded-2xl py-2 text-sm transition-colors ${
                    selected ? 'bg-ink-900 text-white' : 'bg-white text-ink-700 ring-1 ring-ink-100 hover:bg-ink-100'
                  }`}
                >
                  <span className="text-xs opacity-70">{weekday}</span>
                  <span className="font-semibold">{day}</span>
                </button>
              </li>
            )
          })}
        </ul>

        <button
          type="button"
          onClick={() => onShift(7)}
          aria-label="สัปดาห์ถัดไป"
          className="grid size-10 shrink-0 place-items-center rounded-full bg-white ring-1 ring-ink-200 hover:bg-ink-100"
        >
          <Icon name="chevron_right" />
        </button>
      </div>
    </div>
  )
}
