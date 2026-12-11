import { useEffect, useId, useRef } from 'react'
import type { ReactNode } from 'react'
import { Icon } from './Icon.tsx'

type ModalProps = {
  open: boolean
  title: string
  onClose: () => void
  children: ReactNode
}

// ป๊อปอัปที่ใช้ <dialog> ของ HTML: กด Esc ปิดได้ และ focus อยู่ในป๊อปอัปให้เองตามมาตรฐาน browser
export function Modal({ open, title, onClose, children }: ModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null)
  // id ไม่ซ้ำ ใช้ผูกหัวข้อกับป๊อปอัป (หน้าเดียวอาจมีหลายป๊อปอัป)
  const titleId = useId()

  // เปิด/ปิด <dialog> ตามค่า open ที่ส่งเข้ามา
  useEffect(() => {
    const dialog = dialogRef.current
    if (!dialog) return
    if (open && !dialog.open) dialog.showModal()
    if (!open && dialog.open) dialog.close()
  }, [open])

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={titleId}
      // ตอนกด Esc: ไม่ให้ browser ปิดเอง ให้คนที่ใช้ Modal ตัดสินใจผ่าน onClose
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-card bg-white p-0 text-ink-900 shadow-xl backdrop:bg-ink-900/40"
    >
      {/* แสดงเนื้อหาเฉพาะตอนเปิด ฟอร์มข้างในจะได้เริ่มใหม่ทุกครั้งที่เปิด */}
      {open && (
        <div className="p-6">
          <div className="mb-4 flex items-start justify-between gap-4">
            <h2 id={titleId} className="text-lg font-semibold">
              {title}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="ปิด"
              className="rounded-full p-1 text-ink-500 hover:bg-ink-100"
            >
              <Icon name="close" />
            </button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  )
}
