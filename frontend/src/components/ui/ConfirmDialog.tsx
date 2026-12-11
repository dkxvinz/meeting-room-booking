import { Button } from './Button.tsx'
import { Modal } from './Modal.tsx'

type ConfirmDialogProps = {
  open: boolean
  title: string
  description: string
  confirmLabel: string
  // danger (แดง) สำหรับสิ่งที่เสียหายได้ เช่น ยกเลิก ปิดใช้งาน · primary สำหรับสิ่งที่ไม่อันตราย เช่น เปิดใช้งานห้องกลับ
  confirmVariant?: 'danger' | 'primary'
  // true ระหว่างรอ API: ปิดปุ่มยืนยันกันกดซ้ำ
  isPending?: boolean
  // ข้อความ error จาก API (แปลแล้ว) แสดงในป๊อปอัป ผู้ใช้จะได้รู้ว่าทำไม่สำเร็จ
  error?: string
  onConfirm: () => void
  onCancel: () => void
}

// ป๊อปอัปถามยืนยันก่อนทำรายการสำคัญ เช่น ยกเลิกการจอง ปิด/เปิดใช้งานห้อง
export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  confirmVariant = 'danger',
  isPending = false,
  error,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  return (
    <Modal open={open} title={title} onClose={onCancel}>
      <p className="text-ink-700">{description}</p>
      {error && (
        <p role="alert" className="mt-4 rounded-2xl bg-red-50 px-4 py-3 text-sm text-red-800 ring-1 ring-red-100">
          {error}
        </p>
      )}
      <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button variant="secondary" onClick={onCancel} disabled={isPending}>
          ไม่ใช่
        </Button>
        <Button variant={confirmVariant} onClick={onConfirm} disabled={isPending}>
          {isPending ? 'กำลังดำเนินการ...' : confirmLabel}
        </Button>
      </div>
    </Modal>
  )
}
