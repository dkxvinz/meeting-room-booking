import type { ButtonHTMLAttributes } from 'react'

type Variant = 'primary' | 'secondary' | 'danger' | 'danger-soft' | 'ghost'
type Size = 'md' | 'sm'

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant
  // sm ใช้ในแถวของตาราง/รายการ ที่ปุ่มขนาดปกติดูใหญ่เกิน
  size?: Size
}

const variantClass: Record<Variant, string> = {
  primary: 'bg-ink-900 text-white hover:bg-ink-700',
  secondary: 'bg-ink-100 text-ink-900 hover:bg-ink-200',
  // แดงเข้ม: ปุ่มยืนยันในป๊อปอัป (ขั้นสุดท้ายของการลบ/ยกเลิก)
  danger: 'bg-red-600 text-white hover:bg-red-700',
  // แดงพาสเทล: ปุ่มที่เปิดป๊อปอัปยืนยัน (บอกว่าเป็นการยกเลิก แต่ไม่ดุเท่าปุ่มยืนยัน)
  'danger-soft': 'bg-red-50 text-red-700 ring-1 ring-red-200 hover:bg-red-100',
  ghost: 'text-ink-700 hover:bg-ink-100',
}

const sizeClass: Record<Size, string> = {
  md: 'gap-2 px-5 py-2.5 text-sm',
  sm: 'gap-1.5 px-3.5 py-1.5 text-xs',
}

// ปุ่มทรงแคปซูล ใช้ทุกที่ในเว็บ รับ props ของ <button> ได้ทุกตัว (onClick, disabled, type, ...)
export function Button({ variant = 'primary', size = 'md', type = 'button', className = '', ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center rounded-full font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-600 disabled:cursor-not-allowed disabled:opacity-50 ${sizeClass[size]} ${variantClass[variant]} ${className}`}
      {...rest}
    />
  )
}
