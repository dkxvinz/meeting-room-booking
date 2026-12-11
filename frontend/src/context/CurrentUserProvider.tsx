import { useState, type ReactNode } from 'react'
import { setCurrentUserId } from '../api/client.ts'
import { CurrentUserContext } from './CurrentUserContext.ts'

// key ใน localStorage ใช้จำผู้ใช้ที่เลือกไว้ แม้ refresh หน้า
const STORAGE_KEY = 'currentUserId'

// อ่าน id ที่เคยเลือกไว้ ถ้าไม่มีหรือไม่ใช่เลขที่ถูกต้อง คืน null
function readStoredUserId(): number | null {
  const stored = localStorage.getItem(STORAGE_KEY)
  if (stored === null) {
    return null
  }
  const id = Number(stored)
  return Number.isInteger(id) && id > 0 ? id : null
}

export function CurrentUserProvider({ children }: { children: ReactNode }) {
  // ส่งฟังก์ชันให้ useState = รันแค่ตอนสร้างครั้งแรก
  // บอก client ตั้งแต่ตอนนี้ เพื่อให้ request แรกมี X-User-ID
  const [userId, setUserIdState] = useState<number | null>(() => {
    const id = readStoredUserId()
    setCurrentUserId(id)
    return id
  })

  function setUserId(id: number) {
    setCurrentUserId(id) // request ต่อจากนี้ใช้ id ใหม่
    localStorage.setItem(STORAGE_KEY, String(id)) // จำไว้ตอน refresh
    setUserIdState(id) // บอก React ให้วาดหน้าจอใหม่
  }

  return <CurrentUserContext value={{ userId, setUserId }}>{children}</CurrentUserContext>
}
