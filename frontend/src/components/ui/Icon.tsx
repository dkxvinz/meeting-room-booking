// ไอคอนจาก Google Material Symbols (โหลดฟอนต์ไว้ใน index.html)
// ชื่อไอคอนดูได้ที่ https://fonts.google.com/icons เช่น "search", "event"
type IconProps = {
  name: string
  className?: string
}

export function Icon({ name, className = '' }: IconProps) {
  // aria-hidden: ไอคอนเป็นแค่ภาพประกอบ โปรแกรมอ่านหน้าจอจะได้ไม่อ่านชื่อไอคอนออกเสียง
  return (
    <span aria-hidden="true" className={`material-symbols-rounded select-none leading-none ${className}`}>
      {name}
    </span>
  )
}
