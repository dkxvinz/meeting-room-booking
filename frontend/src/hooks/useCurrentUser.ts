import { useContext } from 'react'
import { CurrentUserContext } from '../context/CurrentUserContext.ts'

// ใช้ใน component ไหนก็ได้: const { userId, setUserId } = useCurrentUser()
export function useCurrentUser() {
  const value = useContext(CurrentUserContext)
  if (value === null) {
    throw new Error('useCurrentUser ต้องใช้ภายใน <CurrentUserProvider>')
  }
  return value
}
