type SwitchProps = {
  checked: boolean
  // ชื่อที่โปรแกรมอ่านหน้าจออ่าน เช่น "สถานะ Meeting 1" (role=switch บอกเองว่าเปิด/ปิดอยู่)
  label: string
  onChange: (next: boolean) => void
  disabled?: boolean
}

// สวิตช์เปิด/ปิด ใช้ <button role="switch"> จึงกดด้วย Tab + Space/Enter ได้เหมือนปุ่มทั่วไป
// ไม่ได้เปลี่ยนค่าเอง ส่งค่าที่อยากเปลี่ยนไปให้ผู้ใช้ component ตัดสิน (เช่น ถามยืนยันก่อน)
export function Switch({ checked, label, onChange, disabled = false }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      aria-label={label}
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50 ${
        checked ? 'bg-brand-600' : 'bg-ink-200'
      }`}
    >
      {/* วงกลมด้านใน เลื่อนไปขวาเมื่อเปิด */}
      <span
        aria-hidden="true"
        className={`inline-block size-5 rounded-full bg-white shadow-sm transition-transform ${
          checked ? 'translate-x-[1.375rem]' : 'translate-x-0.5'
        }`}
      />
    </button>
  )
}
