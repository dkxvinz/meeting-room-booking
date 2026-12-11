import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterEach } from 'vitest'

// เพิ่มคำสั่งตรวจอย่าง toBeInTheDocument() ด้วย import บรรทัดแรก
// และล้างหน้าจอจำลองหลังจบแต่ละ test ไม่ให้ test ต่อไปเห็นของค้าง
afterEach(() => {
  cleanup()
})

// jsdom (browser จำลอง) ยังไม่มี showModal/close ของ <dialog> จึงเติมแบบง่ายให้ test ใช้ Modal ได้
// ทำแค่เปิด/ปิด attribute open เหมือน browser จริง (ไม่มีผลกับหน้าเว็บจริง)
HTMLDialogElement.prototype.showModal ??= function (this: HTMLDialogElement) {
  this.open = true
}
HTMLDialogElement.prototype.close ??= function (this: HTMLDialogElement) {
  this.open = false
}
