import { Route, Routes, useLocation } from 'react-router'
import { getErrorMessage } from './api/errors.ts'
import { AppHeader } from './components/layout/AppHeader.tsx'
import { MobileNav } from './components/layout/MobileNav.tsx'
import { UserPicker } from './components/layout/UserPicker.tsx'
import { EmptyState, ErrorState } from './components/ui/States.tsx'
import { useCurrentUser } from './hooks/useCurrentUser.ts'
import { useCurrentUserInfo } from './hooks/useCurrentUserInfo.ts'
import { useUsers } from './hooks/useUsers.ts'
import { AdminRoomsPage } from './pages/admin-rooms.tsx'
import { BookingPage } from './pages/booking.tsx'
import { HomePage } from './pages/homepage.tsx'
import { MyBookingsPage } from './pages/my-bookings.tsx'
import { NotFoundPage } from './pages/not-found.tsx'
import { SchedulePage } from './pages/schedule.tsx'
import { SearchPage } from './pages/search.tsx'

export function App() {
  const { userId, setUserId } = useCurrentUser()
  const users = useUsers()
  const { isAdmin } = useCurrentUserInfo()
  const { pathname } = useLocation()

  // หน้าอื่นนอกจากหน้าแรกต้องรู้ว่าใครใช้งาน (API ต้องมี X-User-ID)
  const needsUser = userId === null && pathname !== '/'

  return (
    <>
      {/* นอก <Routes> = แสดงทุกหน้า */}
      <AppHeader
        isAdmin={isAdmin}
        userPicker={
          // ระหว่างโหลดหรือโหลดไม่สำเร็จ ปิด dropdown ไว้ก่อน
          <UserPicker
            users={users.data ?? []}
            currentUserId={userId}
            onChange={setUserId}
            disabled={users.isPending || users.isError}
          />
        }
      />

      {/* pb-28 เว้นที่ล่างให้ MobileNav บนมือถือ */}
      {/* px-6: เว้นขอบซ้ายขวาให้ช่องกรอกและปุ่มบนมือถือไม่ชิดจอเกินไป (ตรงกับส่วนหัว) */}
      <main className="mx-auto max-w-6xl px-6 py-6 pb-28 md:pb-10">
        {users.isError && (
          <div className="mb-6">
            <ErrorState
              message={`โหลดรายชื่อผู้ใช้ไม่ได้: ${getErrorMessage(users.error)}`}
              onRetry={() => users.refetch()}
            />
          </div>
        )}

        {needsUser ? (
          <EmptyState title="กรุณาเลือกผู้ใช้" description="เลือกชื่อของคุณจากเมนู “ผู้ใช้งาน” ด้านบนก่อนใช้งาน" />
        ) : (
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/search" element={<SearchPage />} />
            <Route path="/schedule" element={<SchedulePage />} />
            <Route path="/booking" element={<BookingPage />} />
            <Route path="/my-bookings" element={<MyBookingsPage />} />
            <Route path="/admin/rooms" element={<AdminRoomsPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        )}
      </main>

      <MobileNav isAdmin={isAdmin} />
    </>
  )
}
