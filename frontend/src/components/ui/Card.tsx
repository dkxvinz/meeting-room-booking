import type { ReactNode } from 'react'

type CardProps = {
  children: ReactNode
  className?: string
}

// การ์ดพื้นขาว มุมโค้งมาก ใช้ห่อเนื้อหาแต่ละส่วน
export function Card({ children, className = '' }: CardProps) {
  return <div className={`rounded-card bg-white p-5 shadow-sm ring-1 ring-ink-100 ${className}`}>{children}</div>
}
