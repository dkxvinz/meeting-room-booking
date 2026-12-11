# API Spec

## 1. ข้อตกลงร่วม

- Base path: `/api/v1` (ยกเว้น `/health` และ `/me`)
- Header: `X-User-ID` ต้องส่งทุกครั้ง ยกเว้น `/health` และ `GET /api/v1/users` (หน้าเว็บต้องได้รายชื่อก่อน ผู้ใช้ถึงจะเลือกตัวเองได้)
- Request ที่มี body ต้องส่ง `Content-Type: application/json`
- วันเวลา: ISO 8601 พร้อม timezone เช่น `2026-12-20T03:00:00Z` ระบบตอบกลับเป็น UTC
- ถ้าส่งเวลาแบบ `+07:00` ใน URL ต้องเขียน `+` เป็น `%2B`
- Pagination: `page` (default 1), `page_size` (default 20, max 100)
  - ค่าน้อยกว่า 1 ใช้ค่า default และ `page_size` เกิน 100 ใช้ 100
  - Response: `{ "data": [...], "meta": { "page": 1, "page_size": 20, "total": 135 } }`
- Error: `{ "error": { "code": "ROOM_NOT_AVAILABLE", "message": "ห้องไม่ว่างในช่วงเวลาที่เลือก" } }`

## 2. Error code ทั้งหมด

| code | HTTP status | ความหมาย |
|---|---|---|
| VALIDATION_ERROR | 400 | ข้อมูลที่ส่งมาไม่ถูกต้อง |
| UNAUTHENTICATED | 401 | ไม่มี X-User-ID หรือไม่พบผู้ใช้ |
| FORBIDDEN | 403 | ไม่มีสิทธิ์ทำรายการนี้ |
| ROOM_NOT_FOUND | 404 | ไม่พบห้อง |
| BOOKING_NOT_FOUND | 404 | ไม่พบการจอง |
| ROOM_NAME_TAKEN | 409 | อาคารนี้มีห้องชื่อนี้แล้ว |
| ROOM_NOT_AVAILABLE | 409 | ห้องไม่ว่างในช่วงเวลาที่เลือก |
| BOOKING_ALREADY_CANCELLED | 409 | การจองถูกยกเลิกไปแล้ว |
| ROOM_INACTIVE | 422 | ห้องปิดใช้งาน |
| CAPACITY_EXCEEDED | 422 | ผู้เข้าร่วมเกินความจุ |
| BOOKING_IN_PAST | 422 | จองเวลาที่ผ่านไปแล้ว |
| INVALID_DURATION | 422 | ไม่อยู่ระหว่าง 30 นาทีถึง 4 ชั่วโมง |
| BOOKING_TOO_FAR_AHEAD | 422 | จองล่วงหน้าเกิน 30 วัน |
| OUTSIDE_BUSINESS_HOURS | 422 | เวลาเริ่มก่อน 08:00 หรือเวลาจบหลัง 20:00 (เวลาไทย) |
| BOOKING_ALREADY_STARTED | 422 | ยกเลิกหลังเวลาเริ่ม |
| REQUEST_ERROR | 4xx | เรียก URL หรือ method ที่ไม่มี (404, 405) |
| INTERNAL_SERVER_ERROR | 500 | ระบบขัดข้อง เกิดได้ทุก endpoint |

## 3. Endpoint

ทุก endpoint ยกเว้น `/health` อาจได้ `401 UNAUTHENTICATED`

### GET /health
เช็กว่า server ทำงาน · Role: ไม่ต้องมี

`200 OK` `{ "status": "ok" }`

### GET /me
ดูข้อมูลผู้เรียก · Role: ทุกคน

`200 OK` `{ "id": 1, "name": "Somchai", "role": "employee" }`

### GET /api/v1/users
ดูผู้ใช้ทั้งหมด · Role: ทุกคน · **ไม่ต้องส่ง `X-User-ID`**  
`200 OK`
```json
{ "data": [{ "id": 1, "name": "Somchai", "role": "employee" }] }
```


### GET /api/v1/rooms
ดูห้องทั้งหมด รวมห้องที่ปิด · Role: ทุกคน

`200 OK`
```json
{ "data": [{ "id": 1, "name": "Meeting 1", "building": "A", "floor": "3", "capacity": 20, "status": "active" }] }
```

### GET /api/v1/rooms/available
ค้นหาห้องว่าง · Role: ทุกคน

| Query | type | กฎ |
|---|---|---|
| start | datetime | required |
| end | datetime | required, หลัง start |
| attendees | integer | required, อย่างน้อย 1 |

`200 OK` รูปแบบเดียวกับ `GET /rooms` ไม่มีห้องว่างได้ `"data": []`

Errors: `400 VALIDATION_ERROR`

### POST /api/v1/rooms
เพิ่มห้อง · Role:Admin

| Body | type | กฎ |
|---|---|---|
| name | string | required, 1–100 ตัวอักษร, ห้ามซ้ำในอาคารเดียวกัน |
| building | string | required, 1–100 ตัวอักษร |
| floor | string | required, 1–10 ตัวอักษร |
| capacity | integer | required, 1–1000 |
| status | string | optional, `active` (default) หรือ `inactive` |

`201 Created`
```json
{ "data": { "id": 6, "name": "Meeting 5", "building": "A", "floor": "4", "capacity": 8, "status": "active" } }
```

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `409 ROOM_NAME_TAKEN`

### PATCH /api/v1/rooms/:id
แก้ไขห้องเฉพาะ field ที่ส่งมา · Role: Admin

Path: `id` integer · Body: เหมือน `POST /rooms` แต่ทุก field เป็น optional

`200 OK` รูปแบบเดียวกับ `POST /rooms`

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 ROOM_NOT_FOUND`, `409 ROOM_NAME_TAKEN`

### POST /api/v1/rooms/:id/deactivate
ปิดใช้งานห้อง · Role: Admin

Path: `id` integer

`200 OK` รูปแบบเดียวกับ `POST /rooms` และ `status` เป็น `inactive`

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 ROOM_NOT_FOUND`

### POST /api/v1/bookings
จองห้อง ผู้เรียกเป็นเจ้าของการจอง · Role: ทุกคน

| Body | type | กฎ |
|---|---|---|
| room_id | integer | required, ห้องต้องมีอยู่และเปิดใช้งาน |
| title | string | required, 1–200 ตัวอักษร |
| attendees | integer | required, อย่างน้อย 1 และไม่เกินความจุห้อง |
| start_time | datetime | required, ไม่ใช่อดีต และล่วงหน้าไม่เกิน 30 วัน |
| end_time | datetime | required, หลัง start_time 30 นาทีถึง 4 ชั่วโมง |

เวลาทำการ: `start_time` ไม่ก่อน 08:00 และ `end_time` ไม่หลัง 20:00 ของวันเดียวกัน **ตามเวลาไทย (UTC+7)** ส่งเวลามาเป็น timezone ไหนก็ได้ server แปลงเป็นเวลาไทยก่อนตรวจ

`201 Created`
```json
{ "data": { "id": 1, "room_id": 1, "user_id": 1, "title": "ประชุมทีม", "attendees": 5, "start_time": "2026-12-20T03:00:00Z", "end_time": "2026-12-20T04:00:00Z", "status": "active" } }
```

Errors: `400 VALIDATION_ERROR`, `404 ROOM_NOT_FOUND`, `409 ROOM_NOT_AVAILABLE`, `422 BOOKING_IN_PAST`, `422 INVALID_DURATION`, `422 BOOKING_TOO_FAR_AHEAD`, `422 OUTSIDE_BUSINESS_HOURS`, `422 ROOM_INACTIVE`, `422 CAPACITY_EXCEEDED`

### GET /api/v1/bookings/me
ดูการจองของตัวเอง เรียงตามเวลาเริ่ม · Role: ทุกคน

| Query | type | กฎ |
|---|---|---|
| from | datetime | optional, เวลาเริ่มตั้งแต่ from |
| to | datetime | optional, เวลาเริ่มก่อน to, ต้องหลัง from |
| page | integer | optional, default 1 |
| page_size | integer | optional, default 20, max 100 |

`200 OK` `data` เป็นรายการการจองรูปแบบเดียวกับ `POST /bookings` พร้อม `meta`

Errors: `400 VALIDATION_ERROR`

### POST /api/v1/bookings/:id/cancel
ยกเลิกการจอง · Role: Admin หรือเจ้าของการจอง

Path: `id` integer

`204 No Content`

Errors: `400 VALIDATION_ERROR`, `403 FORBIDDEN`, `404 BOOKING_NOT_FOUND`, `409 BOOKING_ALREADY_CANCELLED`, `422 BOOKING_ALREADY_STARTED`


### GET /api/v1/bookings
ดูการจองที่ active ของทุกห้องที่คาบเกี่ยวกับช่วงเวลา สำหรับตารางการใช้ห้อง · Role:ทุกคน

| Query | type | กฎ |
|---|---|---|
| from | datetime | required |
| to | datetime | required, หลัง from ไม่เกิน 7 วัน |

`200 OK` ไม่มีหัวข้อและผู้จอง เพราะเป็นการจองของคนอื่น
```json
{ "data": [{ "id": 1, "room_id": 1, "start_time": "2026-12-20T03:00:00Z", "end_time": "2026-12-20T04:00:00Z" }] }
```

Errors: `400 VALIDATION_ERROR`