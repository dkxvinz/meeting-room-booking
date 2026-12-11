// ตัวช่วยสำหรับ test ระดับหน้า: render ทั้งแอป (Router + Query + ผู้ใช้) และจำลอง backend ด้วย fetch ปลอม
// ไม่ได้ใช้ในหน้าเว็บจริง
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { render, screen } from '@testing-library/react'
import { MemoryRouter, useLocation } from 'react-router'
import { vi } from 'vitest'
import type { Booking, Room, User } from '../api/types.ts'
import { App } from '../App.tsx'
import { CurrentUserProvider } from '../context/CurrentUserProvider.tsx'

// ---------- ข้อมูลสำหรับ test เท่านั้น ----------
export const testUsers: User[] = [
  { id: 1, name: 'Somchai', role: 'employee' },
  { id: 5, name: 'Admin1', role: 'admin' },
]

export const testRooms: Room[] = [
  { id: 1, name: 'Meeting 1', building: 'A', floor: '3', capacity: 20, status: 'active' },
  { id: 2, name: 'Meeting 2', building: 'B', floor: '3', capacity: 8, status: 'active' },
  { id: 4, name: 'Meeting 4', building: 'D', floor: '2', capacity: 40, status: 'inactive' },
]

export function testBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 10,
    room_id: 1,
    user_id: 1,
    title: 'ประชุมทีม',
    attendees: 5,
    start_time: '2026-12-15T02:00:00Z', // 15 ธ.ค. 09:00 เวลาไทย
    end_time: '2026-12-15T03:00:00Z',
    status: 'active',
    ...overrides,
  }
}

// ---------- backend ปลอม ----------
type Handler = (request: { url: URL; body: unknown }) => Response
// key เช่น 'GET /rooms', 'POST /bookings', 'POST /bookings/10/cancel'
type Routes = Record<string, Handler>

export const json = (data: unknown, status = 200) => Response.json(data, { status })
export const apiError = (status: number, code: string, message = '') => json({ error: { code, message } }, status)

// ค่าตั้งต้นที่ทุกหน้าใช้ ทับได้ด้วย routes ที่ส่งเข้ามา
const defaultRoutes: Routes = {
  'GET /users': () => json({ data: testUsers }),
  'GET /rooms': () => json({ data: testRooms }),
}

export function mockApi(routes: Routes = {}) {
  const all = { ...defaultRoutes, ...routes }
  const fetchMock = vi.fn(async (input: string, init: RequestInit = {}) => {
    const url = new URL(input, 'http://test')
    const key = `${init.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}`
    const handler = all[key]
    if (!handler) {
      return apiError(404, 'NOT_MOCKED', `ไม่ได้จำลอง ${key}`)
    }
    const body = typeof init.body === 'string' ? JSON.parse(init.body) : undefined
    return handler({ url, body })
  })
  vi.stubGlobal('fetch', fetchMock)

  // request ที่ส่งไปแล้วของ endpoint นั้น (ไว้เช็ก query/body)
  function requests(key: string) {
    return fetchMock.mock.calls
      .map(([input, init = {}]) => ({ url: new URL(input, 'http://test'), init }))
      .filter(({ url, init }) => `${init.method ?? 'GET'} ${url.pathname.replace('/api/v1', '')}` === key)
  }
  return { fetchMock, requests }
}

// ---------- render ทั้งแอป ----------
// แสดง URL ปัจจุบันไว้ในหน้า เพื่อเช็กว่าเปลี่ยนหน้าไปถูกที่ไหม
function CurrentLocation() {
  const location = useLocation()
  return <output data-testid="location">{location.pathname + location.search}</output>
}

export function renderApp(route: string, { userId = 1 }: { userId?: number | null } = {}) {
  localStorage.clear()
  if (userId !== null) {
    localStorage.setItem('currentUserId', String(userId))
  }
  // retry: false ให้ error โผล่ทันที ไม่ต้องรอ retry ใน test
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  })
  return render(
    <QueryClientProvider client={queryClient}>
      <CurrentUserProvider>
        <MemoryRouter initialEntries={[route]}>
          <App />
          <CurrentLocation />
        </MemoryRouter>
      </CurrentUserProvider>
    </QueryClientProvider>,
  )
}

export const currentLocation = () => screen.getByTestId('location').textContent
