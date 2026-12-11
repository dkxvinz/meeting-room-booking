import { afterEach, describe, expect, it, vi } from 'vitest'
import { apiClient, setCurrentUserId } from './client.ts'
import { ApiError, getErrorMessage } from './errors.ts'

// แทน fetch จริงด้วยของปลอมที่ตอบตามที่ test กำหนด (ไม่ต้องเปิด backend)
function mockFetch(response: Response) {
  const fetchMock = vi.fn().mockResolvedValue(response)
  vi.stubGlobal('fetch', fetchMock)
  return fetchMock
}

afterEach(() => {
  vi.unstubAllGlobals()
  setCurrentUserId(null)
})

describe('apiClient', () => {
  it('ส่ง X-User-ID ของผู้ใช้ที่เลือก และเติม /api/v1 ข้างหน้า path', async () => {
    const fetchMock = mockFetch(Response.json({ data: [] }))
    setCurrentUserId(3)

    await apiClient.get('/rooms')

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/rooms')
    expect(new Headers(init.headers).get('X-User-ID')).toBe('3')
  })

  it('error จาก backend กลายเป็น ApiError ที่มี code และแปลเป็นภาษาไทยได้', async () => {
    mockFetch(Response.json({ error: { code: 'ROOM_NOT_AVAILABLE', message: 'room not available' } }, { status: 409 }))

    const error = await apiClient.post('/bookings', {}).catch((e: unknown) => e)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({ status: 409, code: 'ROOM_NOT_AVAILABLE' })
    expect(getErrorMessage(error)).toBe('มีคนจองห้องนี้ในช่วงเวลานี้แล้ว กรุณาเลือกเวลาอื่น')
  })

  it('body ไม่ใช่ JSON (เช่น 502 จาก proxy ตอน Go ปิด) ยังได้ข้อความไทย ไม่พังด้วย SyntaxError', async () => {
    mockFetch(new Response('', { status: 502 }))

    const error = await apiClient.get('/rooms').catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 502, code: 'INTERNAL_SERVER_ERROR' })
    expect(getErrorMessage(error)).toBe('ระบบขัดข้อง กรุณาลองใหม่ภายหลัง')
  })

  it('ยังไม่เลือกผู้ใช้ → ไม่ส่ง X-User-ID (เช่น ตอนโหลดรายชื่อผู้ใช้ครั้งแรก)', async () => {
    const fetchMock = mockFetch(Response.json({ data: [] }))

    await apiClient.get('/users')

    expect(new Headers(fetchMock.mock.calls[0][1].headers).has('X-User-ID')).toBe(false)
  })

  it('POST/PATCH แปลง body เป็น JSON และใส่ Content-Type ให้', async () => {
    const fetchMock = mockFetch(Response.json({ data: {} }))

    await apiClient.patch('/rooms/1', { capacity: 12 })

    const [url, init] = fetchMock.mock.calls[0]
    expect(url).toBe('/api/v1/rooms/1')
    expect(init.method).toBe('PATCH')
    expect(init.body).toBe('{"capacity":12}')
    expect(new Headers(init.headers).get('Content-Type')).toBe('application/json')
  })

  it('POST ไม่มี body → ไม่ใส่ Content-Type', async () => {
    const fetchMock = mockFetch(new Response(null, { status: 204 }))

    await apiClient.post('/bookings/1/cancel')

    const init = fetchMock.mock.calls[0][1]
    expect(init.body).toBeUndefined()
    expect(new Headers(init.headers).has('Content-Type')).toBe(false)
  })

  it('4xx ที่ body ไม่ใช่ JSON → REQUEST_ERROR', async () => {
    mockFetch(new Response('Not Found', { status: 404 }))

    const error = await apiClient.get('/nope').catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 404, code: 'REQUEST_ERROR' })
  })

  it('body เป็น JSON แต่ไม่ใช่รูปแบบ error ของ API → ใช้ค่าสำรอง', async () => {
    mockFetch(Response.json({ message: 'unexpected' }, { status: 500 }))

    const error = await apiClient.get('/rooms').catch((e: unknown) => e)

    expect(error).toMatchObject({ status: 500, code: 'INTERNAL_SERVER_ERROR' })
  })

  it('เน็ตหลุด (fetch throw TypeError) → ส่ง error ต่อให้แปลเป็นข้อความเชื่อมต่อ', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')))

    const error = await apiClient.get('/rooms').catch((e: unknown) => e)

    expect(getErrorMessage(error)).toBe('เชื่อมต่อระบบไม่ได้ กรุณาตรวจสอบการเชื่อมต่อแล้วลองใหม่')
  })

  it('204 No Content ไม่พยายามอ่าน JSON', async () => {
    mockFetch(new Response(null, { status: 204 }))
    await expect(apiClient.post('/bookings/1/cancel')).resolves.toBeUndefined()
  })
})
