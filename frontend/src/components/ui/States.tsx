import type { ReactNode } from 'react'
import { Button } from './Button.tsx'
import { Icon } from './Icon.tsx'

// 3 ใน 4 สถานะของทุกหน้า (โน้ต F00): กำลังโหลด / ไม่มีข้อมูล / error

export function LoadingState({ label = 'กำลังโหลด...' }: { label?: string }) {
  return (
    // role="status": โปรแกรมอ่านหน้าจอจะอ่านข้อความนี้ให้ผู้ใช้รู้ว่ากำลังโหลด
    <div role="status" className="flex items-center justify-center gap-3 py-12 text-ink-500">
      <Icon name="progress_activity" className="animate-spin" />
      <span>{label}</span>
    </div>
  )
}

type EmptyStateProps = {
  title: string
  description?: string
  action?: ReactNode
}

export function EmptyState({ title, description, action }: EmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-white px-6 py-12 text-center ring-1 ring-ink-100">
      <span className="grid size-14 place-items-center rounded-full bg-brand-50 text-brand-700">
        <Icon name="event_busy" className="text-3xl" />
      </span>
      <p className="font-semibold">{title}</p>
      {description && <p className="max-w-sm text-sm text-ink-500">{description}</p>}
      {action}
    </div>
  )
}

type ErrorStateProps = {
  // ข้อความที่แปลแล้วจาก getErrorMessage()
  message: string
  onRetry?: () => void
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    // role="alert": โปรแกรมอ่านหน้าจอจะอ่านทันทีที่ข้อความนี้โผล่
    <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-red-50 px-6 py-10 text-center ring-1 ring-red-100">
      <Icon name="error" className="text-3xl text-red-600" />
      <p className="text-red-800">{message}</p>
      {onRetry && (
        <Button variant="secondary" onClick={onRetry}>
          <Icon name="refresh" />
          ลองใหม่
        </Button>
      )}
    </div>
  )
}
