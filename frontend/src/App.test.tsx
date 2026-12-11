// test ระดับหน้า: render ทั้งแอปจริง แต่ backend เป็นของปลอม (src/test/app.tsx)
// เช็ก flow ที่ผู้ใช้ทำจริง: เลือกผู้ใช้ → ค้นหา → จอง → ดู/ยกเลิกการจอง → admin จัดการห้อง
import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { setCurrentUserId } from './api/client.ts'
import {
  apiError,
  currentLocation,
  json,
  mockApi,
  renderApp,
  testBooking,
  testRooms,
} from './test/app.tsx'

beforeEach(() => {
  // เวลาปัจจุบันคงที่: 14 ธ.ค. 2026 08:00 เวลาไทย (ปลอมแค่ Date ส่วน setTimeout ยังเป็นของจริง)
  vi.useFakeTimers({ toFake: ['Date'] })
  vi.setSystemTime(new Date('2026-12-14T08:00:00+07:00'))
})

afterEach(() => {
  vi.useRealTimers()
  vi.unstubAllGlobals()
  setCurrentUserId(null)
})

const heading = (name: string) => screen.findByRole('heading', { name, level: 1 })

describe('เลือกผู้ใช้', () => {
  it('ยังไม่เลือกผู้ใช้ → หน้าอื่นนอกจากหน้าแรกให้เลือกก่อน · เลือกแล้วจำไว้และส่ง X-User-ID', async () => {
    const api = mockApi({ 'GET /bookings/me': () => json({ data: [], meta: { page: 1, page_size: 10, total: 0 } }) })
    renderApp('/my-bookings', { userId: null })

    expect(await screen.findByText('กรุณาเลือกผู้ใช้')).toBeInTheDocument()
    // ยังไม่เลือก = ยังไม่เรียก API ที่ต้องใช้ X-User-ID
    expect(api.requests('GET /bookings/me')).toHaveLength(0)

    const picker = screen.getByLabelText('ผู้ใช้งาน')
    await waitFor(() => expect(picker).toBeEnabled())
    fireEvent.change(picker, { target: { value: '1' } })

    expect(await heading('การจองของฉัน')).toBeInTheDocument()
    expect(localStorage.getItem('currentUserId')).toBe('1')
    await waitFor(() => expect(api.requests('GET /bookings/me')).toHaveLength(1))
    expect(new Headers(api.requests('GET /bookings/me')[0].init.headers).get('X-User-ID')).toBe('1')
  })

  it('โหลดรายชื่อผู้ใช้ไม่ได้ → แจ้ง error และปิด dropdown', async () => {
    mockApi({ 'GET /users': () => new Response('', { status: 502 }) })
    renderApp('/')

    expect(await screen.findByText('โหลดรายชื่อผู้ใช้ไม่ได้: ระบบขัดข้อง กรุณาลองใหม่ภายหลัง')).toBeInTheDocument()
    expect(screen.getByLabelText('ผู้ใช้งาน')).toBeDisabled()
  })

  it('URL ที่ไม่มีอยู่ → หน้าไม่พบ', async () => {
    mockApi()
    renderApp('/ไม่มีหน้านี้')
    expect(await screen.findByText('ไม่พบหน้านี้')).toBeInTheDocument()
  })
})

describe('หน้าค้นหาห้องว่าง', () => {
  it('กดค้นหาโดยไม่กรอก → error ใต้ช่อง และไม่เรียก API', async () => {
    const api = mockApi()
    renderApp('/search')
    await heading('ค้นหาห้องว่าง')

    fireEvent.click(screen.getByRole('button', { name: 'ค้นหา' }))

    expect(await screen.findByText('กรุณาเลือกวันที่')).toBeInTheDocument()
    expect(api.requests('GET /rooms/available')).toHaveLength(0)
  })

  it('ค่าใน URL ถูกต้อง → ค้นหาด้วยเวลา ISO แล้วกดจองไปหน้าจองพร้อมค่าเดิม', async () => {
    const api = mockApi({ 'GET /rooms/available': () => json({ data: [testRooms[1]] }) })
    renderApp('/search?date=2026-12-20&start=09:00&end=10:00&attendees=5')

    const card = await screen.findByRole('article')
    expect(within(card).getByText('Meeting 2')).toBeInTheDocument()

    const query = api.requests('GET /rooms/available')[0].url.searchParams
    // 09:00 เวลาไทย = 02:00 UTC
    expect(query.get('start')).toBe('2026-12-20T02:00:00.000Z')
    expect(query.get('end')).toBe('2026-12-20T03:00:00.000Z')
    expect(query.get('attendees')).toBe('5')

    fireEvent.click(within(card).getByRole('button', { name: /จองห้องนี้/ }))
    expect(currentLocation()).toBe('/booking?room_id=2&date=2026-12-20&start=09%3A00&end=10%3A00&attendees=5')
  })

  it('กรอกฟอร์มแล้วกดค้นหา → ค่าไปอยู่ใน URL', async () => {
    mockApi({ 'GET /rooms/available': () => json({ data: [] }) })
    renderApp('/search')
    await heading('ค้นหาห้องว่าง')

    fireEvent.change(screen.getByLabelText('วันที่'), { target: { value: '2026-12-20' } })
    fireEvent.change(screen.getByLabelText('เวลาเริ่ม'), { target: { value: '09:00' } })
    fireEvent.change(screen.getByLabelText('เวลาจบ'), { target: { value: '10:00' } })
    fireEvent.change(screen.getByLabelText('จำนวนผู้เข้าร่วม'), { target: { value: '5' } })
    fireEvent.click(screen.getByRole('button', { name: 'ค้นหา' }))

    expect(await screen.findByText('ไม่มีห้องว่างในช่วงเวลานี้')).toBeInTheDocument()
    expect(currentLocation()).toBe('/search?date=2026-12-20&start=09%3A00&end=10%3A00&attendees=5')
  })

  it('API ล่ม → แจ้ง error และกดลองใหม่แล้วโหลดอีกครั้ง', async () => {
    let fail = true
    const api = mockApi({
      'GET /rooms/available': () => (fail ? new Response('', { status: 502 }) : json({ data: [testRooms[0]] })),
    })
    renderApp('/search?date=2026-12-20&start=09:00&end=10:00&attendees=5')

    expect(await screen.findByRole('alert')).toHaveTextContent('ระบบขัดข้อง กรุณาลองใหม่ภายหลัง')

    fail = false
    fireEvent.click(screen.getByRole('button', { name: /ลองใหม่/ }))

    expect(await screen.findByRole('article')).toBeInTheDocument()
    expect(api.requests('GET /rooms/available')).toHaveLength(2)
  })
})

describe('หน้าจองห้อง', () => {
  it('มาจากตารางช่องสุดท้าย 19:30 → เวลาจบเติมให้ไม่เกินเวลาปิด 20:00', async () => {
    mockApi()
    renderApp('/booking?room_id=1&date=2026-12-20&start=19:30')

    expect(await screen.findByLabelText('เวลาจบ')).toHaveValue('20:00')
  })

  it('มาจากตาราง (มีแค่เวลาเริ่ม) → เติมเวลาจบ +1 ชั่วโมงให้', async () => {
    mockApi()
    renderApp('/booking?room_id=1&date=2026-12-20&start=09:00')

    expect(await screen.findByLabelText('เวลาจบ')).toHaveValue('10:00')
    expect(screen.getByLabelText('ห้องประชุม')).toHaveValue('1')
    // ห้องปิดใช้งานเลือกไม่ได้
    expect(screen.queryByRole('option', { name: /Meeting 4/ })).not.toBeInTheDocument()
  })

  it('ข้อมูลไม่ครบ → error ใต้ช่อง และไม่ส่ง POST', async () => {
    const api = mockApi()
    renderApp('/booking?room_id=1&date=2026-12-20&start=09:00')
    await screen.findByLabelText('หัวข้อการประชุม')

    fireEvent.click(screen.getByRole('button', { name: 'ยืนยันการจอง' }))

    expect(await screen.findByText('กรุณากรอกหัวข้อการประชุม')).toBeInTheDocument()
    expect(api.requests('POST /bookings')).toHaveLength(0)
  })

  it('คนเกินความจุห้อง และเวลาผ่านไปแล้ว → error ใต้ช่องก่อนส่ง (กฎเดียวกับ backend)', async () => {
    const api = mockApi()
    // ตอนนี้ (fake) = 14 ธ.ค. 08:00 → 13 ธ.ค. ผ่านไปแล้ว · Meeting 1 จุ 20 คน
    renderApp('/booking?room_id=1&date=2026-12-13&start=09:00&attendees=21')
    fireEvent.change(await screen.findByLabelText('หัวข้อการประชุม'), { target: { value: 'ประชุมใหญ่' } })

    fireEvent.click(screen.getByRole('button', { name: 'ยืนยันการจอง' }))

    expect(await screen.findByText('ห้องนี้รองรับได้ 20 คน')).toBeInTheDocument()
    expect(screen.getByText('ไม่สามารถจองเวลาที่ผ่านมาแล้วได้')).toBeInTheDocument()
    expect(api.requests('POST /bookings')).toHaveLength(0)
  })

  it('จองสำเร็จ → ส่งเวลาเป็น ISO แล้วไปหน้าการจองของฉันพร้อมข้อความแจ้ง', async () => {
    const api = mockApi({
      'POST /bookings': ({ body }) => json({ data: { id: 99, user_id: 1, status: 'active', ...(body as object) } }, 201),
      'GET /bookings/me': () => json({ data: [], meta: { page: 1, page_size: 10, total: 0 } }),
    })
    renderApp('/booking?room_id=1&date=2026-12-20&start=09:00&end=10:30&attendees=5')

    fireEvent.change(await screen.findByLabelText('หัวข้อการประชุม'), { target: { value: 'ประชุมทีม' } })
    fireEvent.click(screen.getByRole('button', { name: 'ยืนยันการจอง' }))

    expect(await screen.findByText('จองห้องสำเร็จ')).toBeInTheDocument()
    expect(currentLocation()).toBe('/my-bookings')
    expect(api.requests('POST /bookings')).toHaveLength(1)
    expect(JSON.parse(String(api.requests('POST /bookings')[0].init.body))).toEqual({
      room_id: 1,
      title: 'ประชุมทีม',
      attendees: 5,
      start_time: '2026-12-20T02:00:00.000Z',
      end_time: '2026-12-20T03:30:00.000Z',
    })
  })

  it('มีคนจองตัดหน้า (409) → แจ้งเป็นภาษาไทย และอยู่หน้าเดิม', async () => {
    mockApi({ 'POST /bookings': () => apiError(409, 'ROOM_NOT_AVAILABLE', 'room not available') })
    renderApp('/booking?room_id=1&date=2026-12-20&start=09:00&end=10:00&attendees=5')

    fireEvent.change(await screen.findByLabelText('หัวข้อการประชุม'), { target: { value: 'ประชุมทีม' } })
    fireEvent.click(screen.getByRole('button', { name: 'ยืนยันการจอง' }))

    expect(await screen.findByRole('alert')).toHaveTextContent('มีคนจองห้องนี้ในช่วงเวลานี้แล้ว กรุณาเลือกเวลาอื่น')
    expect(currentLocation()).toMatch(/^\/booking/)
  })
})

describe('หน้าการจองของฉัน', () => {
  const page = (data: ReturnType<typeof testBooking>[], meta = { page: 1, page_size: 10, total: data.length }) =>
    json({ data, meta })

  it('ยังไม่มีการจอง → แสดงสถานะว่าง', async () => {
    mockApi({ 'GET /bookings/me': () => page([]) })
    renderApp('/my-bookings')
    expect(await screen.findByText('ยังไม่มีการจอง')).toBeInTheDocument()
  })

  it('ยกเลิก: ถามยืนยันก่อน → ส่ง POST cancel → แจ้งผลและโหลดรายการใหม่', async () => {
    let cancelled = false
    const api = mockApi({
      'GET /bookings/me': () => page([testBooking({ status: cancelled ? 'cancelled' : 'active' })]),
      'POST /bookings/10/cancel': () => {
        cancelled = true
        return new Response(null, { status: 204 })
      },
    })
    renderApp('/my-bookings')

    fireEvent.click(await screen.findByRole('button', { name: 'ยกเลิก' }))

    // ยังไม่ยิง API จนกว่าจะยืนยัน
    const dialog = screen.getByRole('dialog', { name: 'ยกเลิกการจอง' })
    expect(dialog).toHaveTextContent('ต้องการยกเลิกประชุม "ประชุมทีม" ใช่หรือไม่')
    expect(api.requests('POST /bookings/10/cancel')).toHaveLength(0)

    fireEvent.click(within(dialog).getByRole('button', { name: 'ยกเลิกการจอง' }))

    expect(await screen.findByText('ยกเลิกการจองแล้ว')).toBeInTheDocument()
    expect(api.requests('POST /bookings/10/cancel')).toHaveLength(1)
    // โหลดใหม่แล้วสถานะเปลี่ยน และไม่มีปุ่มยกเลิกอีก
    await waitFor(() => expect(screen.getAllByText('ยกเลิกแล้ว')).not.toHaveLength(0))
    expect(screen.queryByRole('button', { name: 'ยกเลิก' })).not.toBeInTheDocument()
  })

  it('ยกเลิกไม่สำเร็จ → error อยู่ในป๊อปอัป · กด "ไม่ใช่" แล้วป๊อปอัปปิด', async () => {
    mockApi({
      'GET /bookings/me': () => page([testBooking()]),
      'POST /bookings/10/cancel': () => apiError(409, 'BOOKING_ALREADY_STARTED'),
    })
    renderApp('/my-bookings')

    fireEvent.click(await screen.findByRole('button', { name: 'ยกเลิก' }))
    const dialog = screen.getByRole('dialog')
    fireEvent.click(within(dialog).getByRole('button', { name: 'ยกเลิกการจอง' }))

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('ยกเลิกไม่ได้ เพราะการประชุมเริ่มไปแล้ว')

    fireEvent.click(within(dialog).getByRole('button', { name: 'ไม่ใช่' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('ตัวกรองวันที่: ผิด → แจ้ง error · ถูก → ใส่ใน URL และส่งเป็นช่วงเวลาไทยทั้งวัน', async () => {
    const api = mockApi({ 'GET /bookings/me': () => page([]) })
    renderApp('/my-bookings')
    await screen.findByText('ยังไม่มีการจอง')

    fireEvent.change(screen.getByLabelText('ตั้งแต่วันที่'), { target: { value: '2026-12-20' } })
    fireEvent.change(screen.getByLabelText('ถึงวันที่'), { target: { value: '2026-12-10' } })
    fireEvent.click(screen.getByRole('button', { name: 'กรอง' }))
    expect(await screen.findByText('วันที่สิ้นสุดต้องไม่อยู่ก่อนวันที่เริ่ม')).toBeInTheDocument()

    fireEvent.change(screen.getByLabelText('ถึงวันที่'), { target: { value: '2026-12-31' } })
    fireEvent.click(screen.getByRole('button', { name: 'กรอง' }))

    await waitFor(() => expect(currentLocation()).toBe('/my-bookings?from=2026-12-20&to=2026-12-31'))
    await waitFor(() => expect(api.requests('GET /bookings/me')).toHaveLength(2))
    const query = api.requests('GET /bookings/me')[1].url.searchParams
    expect(query.get('from')).toBe('2026-12-19T17:00:00.000Z') // 20 ธ.ค. 00:00 เวลาไทย
    expect(query.get('to')).toBe('2026-12-31T17:00:00.000Z') // ถึงเที่ยงคืนหลัง 31 ธ.ค. (รวมทั้งวันสุดท้าย)
  })

  it('เปลี่ยนหน้า → page อยู่ใน URL และส่งไป API', async () => {
    const api = mockApi({
      'GET /bookings/me': ({ url }) =>
        page([testBooking({ title: `หน้า ${url.searchParams.get('page')}` })], {
          page: Number(url.searchParams.get('page')),
          page_size: 10,
          total: 15,
        }),
    })
    renderApp('/my-bookings')
    await screen.findByText('หน้า 1 / 2')

    fireEvent.click(screen.getByRole('button', { name: 'หน้าถัดไป' }))

    expect(await screen.findByText('หน้า 2 / 2')).toBeInTheDocument()
    expect(currentLocation()).toBe('/my-bookings?page=2')
    expect(api.requests('GET /bookings/me').at(-1)?.url.searchParams.get('page')).toBe('2')
  })
})

describe('หน้าตารางการใช้ห้อง', () => {
  it('ดึงการจองของทั้งวันตามเวลาไทย · กดช่องว่างแล้วไปหน้าจอง', async () => {
    const api = mockApi({
      // Meeting 1 ถูกจอง 09:00–10:00 เวลาไทย
      'GET /bookings': () =>
        json({ data: [{ id: 1, room_id: 1, start_time: '2026-12-20T02:00:00Z', end_time: '2026-12-20T03:00:00Z' }] }),
    })
    renderApp('/schedule?date=2026-12-20')

    expect((await screen.findAllByLabelText('Meeting 1 เวลา 09:00 ไม่ว่าง')).length).toBeGreaterThan(0)
    const query = api.requests('GET /bookings')[0].url.searchParams
    expect(query.get('from')).toBe('2026-12-19T17:00:00.000Z')
    expect(query.get('to')).toBe('2026-12-20T17:00:00.000Z')

    fireEvent.click(screen.getAllByRole('button', { name: 'Meeting 1 เวลา 10:00 ว่าง กดเพื่อจอง' })[0])
    expect(currentLocation()).toBe('/booking?room_id=1&date=2026-12-20&start=10%3A00')
  })

  it('ไม่ระบุวันหรือวันผิดรูปแบบ → ใช้วันนี้ (เวลาไทย) · เลือกวันอื่นแล้ว URL เปลี่ยน', async () => {
    mockApi({ 'GET /bookings': () => json({ data: [] }) })
    renderApp('/schedule?date=abc')

    const today = await screen.findByRole('button', { name: '2026-12-14' })
    expect(today).toHaveAttribute('aria-pressed', 'true')

    fireEvent.click(screen.getByRole('button', { name: '2026-12-16' }))
    expect(currentLocation()).toBe('/schedule?date=2026-12-16')

    fireEvent.click(screen.getByRole('button', { name: 'สัปดาห์ถัดไป' }))
    expect(currentLocation()).toBe('/schedule?date=2026-12-21')
  })
})

describe('หน้าจัดการห้อง (admin)', () => {
  it('พนักงานเข้าไม่ได้ และไม่เห็นเมนู', async () => {
    mockApi()
    renderApp('/admin/rooms', { userId: 1 })

    expect(await screen.findByText('หน้านี้สำหรับผู้ดูแลระบบ')).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'จัดการห้อง' })).not.toBeInTheDocument()
  })

  it('เพิ่มห้อง: ไม่กรอก → error ใต้ช่อง · ชื่อซ้ำ (409) → แจ้งในป๊อปอัป · สำเร็จ → ปิดป๊อปอัป', async () => {
    let attempts = 0
    const api = mockApi({
      'POST /rooms': ({ body }) => {
        attempts += 1
        return attempts === 1 ? apiError(409, 'ROOM_NAME_TAKEN') : json({ data: { id: 9, ...(body as object) } }, 201)
      },
    })
    renderApp('/admin/rooms', { userId: 5 })

    fireEvent.click(await screen.findByRole('button', { name: /เพิ่มห้อง/ }))
    const dialog = screen.getByRole('dialog', { name: 'เพิ่มห้องประชุม' })
    const submit = within(dialog).getByRole('button', { name: 'เพิ่มห้อง' })

    fireEvent.click(submit)
    expect(await within(dialog).findByText('กรุณากรอกชื่อห้อง')).toBeInTheDocument()
    expect(api.requests('POST /rooms')).toHaveLength(0)

    fireEvent.change(within(dialog).getByLabelText('ชื่อห้อง'), { target: { value: 'Meeting 1' } })
    fireEvent.change(within(dialog).getByLabelText('อาคาร'), { target: { value: 'A' } })
    fireEvent.change(within(dialog).getByLabelText('ชั้น'), { target: { value: '3' } })
    fireEvent.change(within(dialog).getByLabelText('ความจุ (คน)'), { target: { value: '12' } })
    fireEvent.click(submit)

    expect(await within(dialog).findByRole('alert')).toHaveTextContent('อาคารนี้มีห้องชื่อนี้แล้ว กรุณาใช้ชื่ออื่น')

    fireEvent.change(within(dialog).getByLabelText('ชื่อห้อง'), { target: { value: 'Meeting 9' } })
    fireEvent.click(submit)

    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(api.requests('POST /rooms').at(-1)?.init.body).toBe(
      JSON.stringify({ name: 'Meeting 9', building: 'A', floor: '3', capacity: 12, status: 'active' }),
    )
  })

  it('แก้ไขห้อง: ฟอร์มกรอกค่าเดิมให้ แล้วส่ง PATCH', async () => {
    const api = mockApi({ 'PATCH /rooms/2': ({ body }) => json({ data: { id: 2, ...(body as object) } }) })
    renderApp('/admin/rooms', { userId: 5 })

    fireEvent.click((await screen.findAllByRole('button', { name: 'แก้ไข Meeting 2' }))[0])
    const dialog = screen.getByRole('dialog', { name: 'แก้ไขห้องประชุม' })
    expect(within(dialog).getByLabelText('ความจุ (คน)')).toHaveValue(8)

    fireEvent.change(within(dialog).getByLabelText('ความจุ (คน)'), { target: { value: '10' } })
    fireEvent.click(within(dialog).getByRole('button', { name: 'บันทึกการแก้ไข' }))

    await waitFor(() => expect(api.requests('PATCH /rooms/2')).toHaveLength(1))
    expect(JSON.parse(String(api.requests('PATCH /rooms/2')[0].init.body))).toMatchObject({ capacity: 10 })
  })

  it('สวิตช์ปิดใช้งานห้อง: ถามยืนยันก่อน แล้วส่ง POST deactivate', async () => {
    const api = mockApi({
      'POST /rooms/1/deactivate': () => json({ data: { ...testRooms[0], status: 'inactive' } }),
    })
    renderApp('/admin/rooms', { userId: 5 })

    fireEvent.click((await screen.findAllByRole('switch', { name: 'สถานะ Meeting 1' }))[0])
    const dialog = screen.getByRole('dialog', { name: 'ปิดใช้งานห้อง' })
    expect(api.requests('POST /rooms/1/deactivate')).toHaveLength(0)

    fireEvent.click(within(dialog).getByRole('button', { name: 'ปิดใช้งาน' }))

    await waitFor(() => expect(api.requests('POST /rooms/1/deactivate')).toHaveLength(1))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('สวิตช์เปิดใช้งานห้องที่ปิดอยู่: ถามยืนยัน (กดไม่ใช่ได้) แล้วส่ง PATCH status=active', async () => {
    const api = mockApi({
      'PATCH /rooms/4': () => json({ data: { ...testRooms[2], status: 'active' } }),
    })
    renderApp('/admin/rooms', { userId: 5 })

    // กดแล้วกด "ไม่ใช่" → ไม่ส่งอะไร
    fireEvent.click((await screen.findAllByRole('switch', { name: 'สถานะ Meeting 4' }))[0])
    fireEvent.click(within(screen.getByRole('dialog', { name: 'เปิดใช้งานห้อง' })).getByRole('button', { name: 'ไม่ใช่' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
    expect(api.requests('PATCH /rooms/4')).toHaveLength(0)

    fireEvent.click(screen.getAllByRole('switch', { name: 'สถานะ Meeting 4' })[0])
    fireEvent.click(within(screen.getByRole('dialog', { name: 'เปิดใช้งานห้อง' })).getByRole('button', { name: 'เปิดใช้งาน' }))

    await waitFor(() => expect(api.requests('PATCH /rooms/4')).toHaveLength(1))
    expect(JSON.parse(String(api.requests('PATCH /rooms/4')[0].init.body))).toMatchObject({ status: 'active' })
  })
})
