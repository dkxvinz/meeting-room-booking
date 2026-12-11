import { afterEach, describe, expect, it, vi } from 'vitest'
import { cancelBooking, createBooking, getMyBookings, getSchedule } from './bookings.ts'
import { deactivateRoom, getAvailableRooms, getRooms, updateRoom } from './rooms.ts'
import { getUsers } from './users.ts'

// ตรวจว่าแต่ละฟังก์ชันเรียก URL / method ตรงกับ docs/api-spec.md และแกะ { data } ออกให้
function mockFetch(response: Response = Response.json({ data: [] })) {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

// URL ที่ถูกเรียกครั้งแรก แยกเป็น path + query เพื่อเช็กทีละค่า
function calledUrl(fetchMock: ReturnType<typeof mockFetch>) {
  return new URL(fetchMock.mock.calls[0][0], 'http://test')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

describe('rooms / users API', () => {
  it('getRooms และ getUsers คืนเฉพาะ data', async () => {
    const room = { id: 1, name: 'Meeting 1', building: 'A', floor: '3', capacity: 20, status: 'active' }
    mockFetch(Response.json({ data: [room] }))
    await expect(getRooms()).resolves.toEqual([room])

    const fetchMock = mockFetch(Response.json({ data: [] }))
    await expect(getUsers()).resolves.toEqual([])
    expect(calledUrl(fetchMock).pathname).toBe('/api/v1/users')
  })

  it('getAvailableRooms ส่ง start/end/attendees ใน query (encode เครื่องหมายพิเศษให้)', async () => {
    const fetchMock = mockFetch()

    await getAvailableRooms({ start: '2026-12-20T02:00:00.000Z', end: '2026-12-20T03:00:00+07:00', attendees: 5 })

    const url = calledUrl(fetchMock)
    expect(url.pathname).toBe('/api/v1/rooms/available')
    expect(url.searchParams.get('start')).toBe('2026-12-20T02:00:00.000Z')
    // + ต้องถูก encode เป็น %2B ไม่งั้น server อ่านเป็นช่องว่าง
    expect(fetchMock.mock.calls[0][0]).toContain('%2B07%3A00')
    expect(url.searchParams.get('attendees')).toBe('5')
  })

  it('updateRoom ใช้ PATCH /rooms/:id และ deactivateRoom ใช้ POST /rooms/:id/deactivate', async () => {
    const input = { name: 'A1', building: 'A', floor: '1', capacity: 10, status: 'active' as const }
    let fetchMock = mockFetch(Response.json({ data: { id: 7, ...input } }))
    await expect(updateRoom(7, input)).resolves.toMatchObject({ id: 7 })
    expect(fetchMock.mock.calls[0]).toEqual(['/api/v1/rooms/7', expect.objectContaining({ method: 'PATCH' })])

    fetchMock = mockFetch(Response.json({ data: { id: 7, ...input, status: 'inactive' } }))
    await deactivateRoom(7)
    expect(fetchMock.mock.calls[0]).toEqual(['/api/v1/rooms/7/deactivate', expect.objectContaining({ method: 'POST' })])
  })
})

describe('bookings API', () => {
  it('getSchedule ส่งช่วงเวลา from/to', async () => {
    const fetchMock = mockFetch()

    await getSchedule('2026-12-19T17:00:00.000Z', '2026-12-20T17:00:00.000Z')

    const url = calledUrl(fetchMock)
    expect(url.pathname).toBe('/api/v1/bookings')
    expect(url.searchParams.get('from')).toBe('2026-12-19T17:00:00.000Z')
    expect(url.searchParams.get('to')).toBe('2026-12-20T17:00:00.000Z')
  })

  it('getMyBookings ใช้ page_size ตาม api-spec และไม่ส่งตัวกรองที่ว่าง', async () => {
    const page = { data: [], meta: { page: 2, page_size: 10, total: 0 } }
    const fetchMock = mockFetch(Response.json(page))

    // คืนทั้ง data และ meta (ไม่แกะ data ออกเหมือน endpoint อื่น เพราะต้องใช้ meta ทำ pagination)
    await expect(getMyBookings({ page: 2, pageSize: 10 })).resolves.toEqual(page)

    const url = calledUrl(fetchMock)
    expect(url.pathname).toBe('/api/v1/bookings/me')
    expect(url.searchParams.get('page')).toBe('2')
    expect(url.searchParams.get('page_size')).toBe('10')
    expect(url.searchParams.has('from')).toBe(false)
    expect(url.searchParams.has('to')).toBe(false)
  })

  it('getMyBookings ส่ง from/to เมื่อมีค่า', async () => {
    const fetchMock = mockFetch(Response.json({ data: [], meta: { page: 1, page_size: 10, total: 0 } }))

    await getMyBookings({ from: 'A', to: 'B', page: 1, pageSize: 10 })

    expect(calledUrl(fetchMock).searchParams.get('from')).toBe('A')
    expect(calledUrl(fetchMock).searchParams.get('to')).toBe('B')
  })

  it('createBooking ส่ง body ตาม BookingInput และ cancelBooking รับ 204 ได้', async () => {
    const input = {
      room_id: 1,
      title: 'ประชุม',
      attendees: 5,
      start_time: '2026-12-20T02:00:00.000Z',
      end_time: '2026-12-20T03:00:00.000Z',
    }
    let fetchMock = mockFetch(Response.json({ data: { id: 9, ...input } }, { status: 201 }))
    await expect(createBooking(input)).resolves.toMatchObject({ id: 9 })
    expect(JSON.parse(fetchMock.mock.calls[0][1].body)).toEqual(input)

    fetchMock = mockFetch(new Response(null, { status: 204 }))
    await expect(cancelBooking(9)).resolves.toBeUndefined()
    expect(fetchMock.mock.calls[0][0]).toBe('/api/v1/bookings/9/cancel')
  })
})
