import { ApiError } from './errors'
import type { ErrorInfo, ErrorResponse } from './types'

// ทุก endpoint อยู่ใต้ /api/v1 และเรียกผ่าน proxy ของ Vite (ดู vite.config.ts) จึงไม่ต้องใส่ host
const API_PREFIX = '/api/v1'

// id ของผู้ใช้ที่เลือกในส่วนหัว ฝั่ง React เป็นคนตั้งค่าผ่าน setCurrentUserId
let currentUserId: number | null = null

export function setCurrentUserId(id: number | null): void {
  currentUserId = id
}

// เช็กว่า body เป็นรูป { error: { code, message } } จริงไหม
// ต้องเช็กเองเพราะ TypeScript ไม่ได้ตรวจข้อมูลตอนรัน
function isErrorResponse(body: unknown): body is ErrorResponse {
  if (typeof body !== 'object' || body === null || !('error' in body)) {
    return false
  }
  const error = body.error
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    'message' in error &&
    typeof error.code === 'string' &&
    typeof error.message === 'string'
  )
}

// แปลง response ที่ไม่ใช่ 2xx เป็น ApiError
async function toApiError(res: Response): Promise<ApiError> {
  // ค่าสำรอง ใช้เมื่อ body ไม่ใช่ JSON เช่น 502 จาก proxy ตอน Go ปิดอยู่
  let info: ErrorInfo = {
    code: res.status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_ERROR',
    message: '',
  }

  try {
    const body: unknown = await res.json()
    if (isErrorResponse(body)) {
      info = body.error
    }
  } catch {
    // body ไม่ใช่ JSON ใช้ค่าสำรองด้านบน
  }

  return new ApiError(res.status, info)
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers)

  // api-spec: request ที่มี body ต้องส่ง Content-Type: application/json
  if (options.body !== undefined && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  // api-spec: ทุก endpoint ใต้ /api/v1 ต้องส่ง X-User-ID
  if (currentUserId !== null) {
    headers.set('X-User-ID', String(currentUserId))
  }

  // ถ้าส่ง request ไม่ออก (เน็ตหลุด, dev server ปิด) fetch จะ throw TypeError ตรงนี้
  const res = await fetch(API_PREFIX + path, { ...options, headers })

  // fetch ไม่ throw เมื่อได้ 4xx/5xx ต้องเช็กเอง
  if (!res.ok) {
    throw await toApiError(res)
  }

  // 204 ไม่มี body (เช่น POST /bookings/:id/cancel) ถ้าเรียก res.json() จะพัง
  if (res.status === 204) {
    return undefined as T
  }

  // บอก TypeScript ว่าเป็น T โดยไม่ได้ตรวจจริง type ใน types.ts จึงต้องตรงกับ api-spec
  return (await res.json()) as T
}

function toJsonBody(body: unknown): string | undefined {
  return body === undefined ? undefined : JSON.stringify(body)
}

// เรียกใช้แบบ apiClient.get<ApiResponse<User[]>>('/users')
export const apiClient = {
  get: <T>(path: string) => request<T>(path, { method: 'GET' }),

  post: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'POST', body: toJsonBody(body) }),

  patch: <T>(path: string, body?: unknown) =>
    request<T>(path, { method: 'PATCH', body: toJsonBody(body) }),
}
