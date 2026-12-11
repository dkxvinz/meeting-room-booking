import type { User } from '../../api/types.ts'

type UserPickerProps = {
  users: User[]
  // null = ยังไม่ได้เลือกใคร
  currentUserId: number | null
  onChange: (userId: number) => void
  disabled?: boolean
}

const roleLabel = { employee: 'พนักงาน', admin: 'ผู้ดูแล' } as const

// dropdown เลือกผู้ใช้แทนการ login (รายชื่อมาจาก GET /api/v1/users ที่คุณดึงมาส่งให้)
export function UserPicker({ users, currentUserId, onChange, disabled = false }: UserPickerProps) {
  // ผู้ใช้ที่เลือกอยู่ ใช้แสดงป้าย role ข้าง dropdown
  const currentUser = users.find((user) => user.id === currentUserId)

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="user-picker" className="text-sm text-ink-500">
        ผู้ใช้งาน
      </label>
      <select
        id="user-picker"
        value={currentUserId ?? ''}
        disabled={disabled}
        onChange={(event) => onChange(Number(event.target.value))}
        className="rounded-full border border-ink-200 bg-white px-4 py-2 text-sm font-medium outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
      >
        {currentUserId === null && (
          <option value="" disabled>
            เลือกผู้ใช้
          </option>
        )}
        {users.map((user) => (
          <option key={user.id} value={user.id}>
            {user.name}
          </option>
        ))}
      </select>
      {/* ป้ายแสดงอย่างเดียว กดไม่ได้ (ยังไม่เลือกผู้ใช้ = ไม่แสดง) */}
      {currentUser && (
        <span
          className={
            currentUser.role === 'admin'
              ? 'rounded-full bg-brand-600 px-3 py-1 text-xs font-medium text-white'
              : 'rounded-full bg-brand-100 px-3 py-1 text-xs font-medium text-brand-600'
          }
        >
          {roleLabel[currentUser.role]}
        </span>
      )}
    </div>
  )
}
