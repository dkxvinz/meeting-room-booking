# หน้าเว็บระบบจองห้องประชุม

## 1. ภาพรวม

หน้าเว็บของระบบจองห้องประชุม ใช้ API จาก backend ในโปรเจกต์เดียวกัน ไม่มีข้อมูลปลอม
- **พนักงาน:** ค้นหาห้องว่าง, ดูตารางการใช้ห้องรายวัน, จองห้อง, ดูและยกเลิกการจองของตัวเอง
- **admin:** ทำได้เหมือนพนักงาน และเพิ่ม แก้ไข ปิดใช้งานห้องได้ด้วย
- ไม่มีหน้า login ให้เลือกผู้ใช้จากเมนู "ผู้ใช้งาน" ที่ส่วนหัว ทุก request จะส่ง `X-User-ID` ของคนที่เลือก และหน้าจอเปลี่ยนตามสิทธิ์ทันที

| หน้า | path |
|---|---|
| หน้าแรก | `/` |
| ค้นหาห้องว่าง | `/search` |
| ตารางการใช้ห้องรายวัน | `/schedule` |
| จองห้อง | `/booking` |
| การจองของฉัน | `/my-bookings` |
| จัดการห้อง (admin) | `/admin/rooms` |

รายละเอียดแต่ละหน้าและภาพหน้าจอ: [docs/screens.md](docs/screens.md)

Stack: Vite, React 19, TypeScript, TanStack Query v5, React Router v7, zod 4, Tailwind CSS v4, Vitest + Testing Library

## 2. สิ่งที่ต้องติดตั้งก่อน

| โปรแกรม | เวอร์ชันที่ใช้ |
|---|---|
| Node.js | 22.16.0 |
| npm | 10.9.2 |
| Docker Desktop | สำหรับรัน backend ดู [README หลัก](../README.md) |

## 3. วิธีรัน

1. รัน backend ก่อน (ที่ root ของโปรเจกต์) ตาม [README หลัก](../README.md) ข้อ 3 ให้ `http://localhost:8080/health` ตอบ 200
2. เปิด terminal ใหม่ แล้วรันหน้าเว็บ

```powershell
cd frontend
npm install
npm run dev
```

3. เปิด `http://localhost:5173` แล้วเลือกผู้ใช้จากเมนูด้านบน (เช่น Somchai = พนักงาน, Admin1 = admin)

build สำหรับ deploy: `npm run build` (ได้ไฟล์ใน `dist/`)

## 4. วิธีรัน test

```powershell
cd frontend
npm test            # รันค้างไว้ รันใหม่เมื่อแก้ไฟล์
npx vitest run      # รันครั้งเดียว
npm run lint        # ตรวจโค้ดด้วย ESLint
npx tsc -b          # ตรวจ type
```

มี 132 กรณีใน 18 ไฟล์ แบ่งเป็น 3 ระดับ test ทั้งหมดไม่ต้องเปิด backend (`fetch` ถูกแทนด้วยของปลอม)

**1. logic (ไม่มีหน้าจอ)**

| ไฟล์ | ทดสอบอะไร |
|---|---|
| `src/api/client.test.ts` | ส่ง/ไม่ส่ง `X-User-ID`, body เป็น JSON + `Content-Type`, แปลง error body เป็น `ApiError` + ข้อความไทย, 4xx/5xx ที่ไม่ใช่ JSON, เน็ตหลุด, รับ 204 |
| `src/api/errors.test.ts` | ข้อความไทยตาม code, `VALIDATION_ERROR` ใช้ข้อความจาก backend, code ไม่รู้จัก, `TypeError` = เชื่อมต่อไม่ได้ |
| `src/api/endpoints.test.ts` | ทุกฟังก์ชันใน `rooms.ts`, `bookings.ts`, `users.ts` เรียก URL/method/query ตรงกับ api-spec (เช่น `page_size`, encode `+07:00`) |
| `src/lib/datetime.test.ts` | แปลงเวลาไทย ↔ ISO, ช่วงทั้งวัน, วันนี้ตามเวลาไทย, บวกวันข้ามเดือน/ปี/29 ก.พ., บวกนาทีเลยเที่ยงคืน |
| `src/lib/schemas.test.ts` | กฎ zod ทุกฟอร์มรวมค่าขอบ (30 นาที/4 ชั่วโมงพอดี, 200 ตัวอักษร, ความจุ 1/1000, วันกรองเท่ากัน) เวลาทำการ 08:00–20:00 (พอดีผ่าน/เลยไม่ผ่าน ทั้งฟอร์มค้นหาและจอง) และกฎจองที่ต้องรู้เวลาปัจจุบัน/ห้อง (เวลาผ่านแล้ว, ล่วงหน้า 30 วันพอดี/เกิน, คนเท่ากับ/เกินความจุ) |
| `src/components/format.test.ts` | วันที่/เวลา/เดือนแบบไทย ปี พ.ศ. และเวลา UTC ตอนดึกเป็นวันถัดไป |

**2. component (render ทีละชิ้น)**

| ไฟล์ | ทดสอบอะไร |
|---|---|
| `components/booking/BookingForm.test.tsx` | เลือกได้เฉพาะห้องที่เปิด, รายละเอียดห้องที่เลือก, ส่งค่า, error ใต้ช่อง + error รวม, ปิดปุ่มระหว่างส่ง |
| `components/search/SearchRoomsForm.test.tsx` | ส่งค่าฟอร์ม, error ใต้ช่อง, การ์ดห้องเรียงข้อมูลแนวตั้ง, กดจองได้ห้องที่ถูก (ชื่อซ้ำคนละอาคาร) |
| `components/schedule/DateStrip.test.tsx` | 7 วัน + วันที่เลือก, ชื่อเดือน, เลื่อนสัปดาห์, เลือกจากปฏิทิน |
| `components/schedule/ScheduleGrid.test.tsx` | ช่องที่ถูกจองกดไม่ได้, กดช่องว่างส่งห้อง/วัน/เวลา |
| `components/my-bookings/BookingList.test.tsx` | ชื่อห้อง/เวลาไทย, ปุ่มยกเลิกเฉพาะที่ active และยังไม่เริ่ม, ตัวกรอง (กรอง/ล้าง/error) |
| `components/admin/RoomTable.test.tsx` | สวิตช์สถานะบอกเปิด/ปิดถูก, กดแล้วส่งห้องออกไปโดยยังไม่เปลี่ยนเอง, ปุ่มแก้ไขทุกห้อง |
| `components/layout/Navigation.test.tsx`, `AppHeader.test.tsx` | เมนู admin, ชื่อสั้นบนมือถือ, เมนูหน้าปัจจุบัน, เลือกผู้ใช้ + ป้าย role |
| `components/ui/Common.test.tsx`, `ConfirmDialog.test.tsx`, `Field.test.tsx` | แบ่งหน้า, 3 สถานะ (โหลด/ว่าง/error + ลองใหม่), ป้ายสถานะ, ป๊อปอัปยืนยัน, label + error |

**3. ทั้งแอป (`src/App.test.tsx`)** render แอปจริงพร้อม Router + TanStack Query แต่ backend เป็นของปลอม (`src/test/app.tsx`) และล็อกเวลาเป็น 14 ธ.ค. 2026 08:00

- เลือกผู้ใช้: ยังไม่เลือกต้องเลือกก่อน, จำใน localStorage, ส่ง `X-User-ID`, โหลดรายชื่อไม่ได้
- ค้นหา: error ใต้ช่องโดยไม่เรียก API, ส่งเวลา ISO, ค่าอยู่ใน URL, API ล่มแล้วกดลองใหม่, กดจองไปหน้าจองพร้อมค่า
- จอง: เติมเวลาจบ +1 ชั่วโมง (ช่อง 19:30 เติมแค่ถึง 20:00), ไม่ส่งถ้าข้อมูลผิด, คนเกินความจุ/เวลาผ่านแล้วขึ้น error ใต้ช่อง, สำเร็จแล้วไปหน้าการจองของฉัน, 409 แจ้งภาษาไทย
- การจองของฉัน: ยืนยันก่อนยกเลิก, error ในป๊อปอัป, ตัวกรองวันที่เป็นช่วงเวลาไทยทั้งวัน, เปลี่ยนหน้า
- ตาราง: ช่วงเวลาทั้งวันตามเวลาไทย, กดช่องว่างไปหน้าจอง, วันผิดรูปแบบใช้วันนี้
- admin: พนักงานเข้าไม่ได้, เพิ่มห้อง (error ใต้ช่อง → ชื่อซ้ำ 409 → สำเร็จ), แก้ไข (PATCH), สวิตช์ปิดใช้งาน (ยืนยันก่อน → POST deactivate), สวิตช์เปิดกลับ (กดไม่ใช่ได้ → PATCH status=active)

## 5. Environment variables

ไม่ต้องสร้าง `.env` ก็รันได้ (ใช้ค่า default) ถ้าจะเปลี่ยน ให้คัดลอก `.env.example` เป็น `.env` แล้วแก้ค่า

```powershell
Copy-Item .env.example .env
```

| ชื่อ | ความหมาย | ค่า default |
|---|---|---|
| `API_PROXY_TARGET` | backend ที่ Vite dev server ส่งต่อ `/api/v1` ไปให้ (ดูข้อ 7) | `http://localhost:8080` |

- ค่านี้อ่านใน `vite.config.ts` ด้วย `loadEnv` ใช้เฉพาะ dev server ไม่ถูกใส่ในโค้ดหน้าเว็บ (ไม่ได้ขึ้นต้นด้วย `VITE_`)
- โค้ดหน้าเว็บเรียก API ด้วย path `/api/v1/...` เสมอ จึงไม่ต้องรู้ที่อยู่ backend
- แก้ `.env` แล้วต้องรัน `npm run dev` ใหม่

## 6. โครงสร้างโปรเจกต์

```
src/
├─ api/          คุยกับ backend ทั้งหมด (เหมือน repository ของ backend)
│  ├─ client.ts  fetch กลาง: เติม /api/v1, ใส่ X-User-ID, แปลง error เป็น ApiError
│  ├─ errors.ts  ApiError + แปล error code เป็นข้อความไทยที่จุดเดียว
│  ├─ types.ts   ชนิดข้อมูลตาม api-spec
│  └─ users.ts, rooms.ts, bookings.ts   ฟังก์ชันละ 1 endpoint
├─ hooks/        TanStack Query เรียก api/ (useRooms, useBookings, useUsers, ...)
├─ context/      ผู้ใช้ปัจจุบัน (state + localStorage)
├─ lib/          แปลงเวลาไทย ↔ ISO (datetime.ts), กฎตรวจฟอร์มด้วย zod (schemas.ts)
├─ pages/        1 ไฟล์ต่อ 1 หน้า: อ่าน URL, เรียก hook, ตรวจฟอร์ม, ส่ง props ให้ component
├─ components/   แสดงผลอย่างเดียว รับข้อมูลผ่าน props ไม่เรียก API เอง
│  ├─ ui/        ปุ่ม, ช่องกรอก, ป๊อปอัป, 3 สถานะ (กำลังโหลด / ว่าง / error)
│  └─ layout/, search/, schedule/, booking/, my-bookings/, admin/, home/
└─ test/         ตั้งค่า Vitest + ตัวช่วย render ทั้งแอปและ backend ปลอม (app.tsx)
```

ทิศทางการเรียก: `pages → hooks → api` (component ไม่เรียก `fetch` เอง)

## 7. การจัดการ CORS

ไม่ได้เปิด CORS ที่ backend แต่ใช้ **proxy ของ Vite** แทน
- หน้าเว็บอยู่ที่ `localhost:5173` ส่วน API อยู่ที่ `localhost:8080` ถือเป็นคนละ origin browser จึงบล็อกถ้าเรียกตรง
- หน้าเว็บจึงเรียก `/api/v1/...` ที่ `5173` (origin เดียวกัน) แล้ว Vite dev server ส่งต่อไปที่ `8080` ให้ เพราะ Vite ไม่ใช่ browser จึงไม่ติด CORS
- ⚠️ proxy นี้ใช้ได้เฉพาะตอน `npm run dev` ถ้า deploy จริงต้องให้ web server (เช่น nginx) ส่งต่อแบบเดียวกัน หรือเปิด CORS ที่ backend

## 8. การเปลี่ยนแปลง API

| เปลี่ยนอะไร | เหตุผล |
|---|---|
| เพิ่ม `GET /api/v1/users` คืน `id`, `name`, `role` ของผู้ใช้ทุกคน เรียงตาม id | ตัวเลือกผู้ใช้ที่ส่วนหัวต้องแสดงรายชื่อผู้ใช้ทั้งหมด แต่ backend เดิมมีแค่ `/me` ที่ดูได้ทีละคน |
| `GET /api/v1/users` **ไม่ต้องส่ง `X-User-ID`** (ย้าย route ไว้ก่อน middleware Auth) | ตอนเปิดเว็บครั้งแรกยังไม่มีใครถูกเลือก ถ้าต้องมี header จะได้ 401 และไม่มีรายชื่อให้เลือก (ไก่กับไข่) ระบบไม่มี login อยู่แล้ว และข้อมูลมีแค่ id, ชื่อ, role |
| เพิ่มกฎเวลาทำการ: จองได้เฉพาะ 08:00–20:00 เวลาไทย ไม่งั้นตอบ `422 OUTSIDE_BUSINESS_HOURS` (`service/business_hours.go`) | พี่เลี้ยง/ผู้ใช้ต้องการให้ห้องใช้ได้ถึง 2 ทุ่ม ถ้าจำกัดแค่หน้าตาราง ผู้ใช้ยังจองดึกได้จากหน้าค้นหาหรือยิง API เอง จึงต้องให้ backend ตัดสิน และ frontend ตรวจกฎเดียวกันด้วย zod |
| เพิ่ม `GET /api/v1/bookings?from=&to=` คืนการจองที่ active ของทุกห้อง (เฉพาะห้องและเวลา) ช่วงละไม่เกิน 7 วัน | หน้าตารางการใช้ห้องต้องรู้ว่าห้องไหนถูกจองช่วงไหน แต่ backend เดิมมีแค่ `bookings/me` ที่เห็นเฉพาะของตัวเอง ไม่ส่งหัวข้อและผู้จองเพราะเป็นข้อมูลของคนอื่น |

อัปเดต `docs/api-spec.md` และ `docs/requests.http` ให้ตรงกันแล้ว

## 9. วิธีจัดการ CSS และ library ที่เพิ่มเอง

- **CSS: Tailwind CSS v4** (ติดตั้งผ่าน `@tailwindcss/vite`)
  - เขียน style ในไฟล์ `.tsx` ได้เลยทำให้ทำงานเร็ว และทำหน้ามือถือ 375px ง่ายด้วย `sm:`, `md:`
  - สีและฟอนต์ของธีมกำหนดที่เดียวใน `src/index.css` (`@theme`)
  - สิ่งที่ต้องแลก: ต้องจำชื่อ class และ `className` บางที่ยาว
  - ไม่ใช้ชุด component สำเร็จรูป (shadcn/ui, MUI) ใช้ HTML ปกติ (`<select>`, `<dialog>`, `<label>`) ที่ใช้ keyboard ได้เอง
- **ฟอนต์และไอคอน:** Noto Sans Thai และ Material Symbols Rounded เก็บไว้ในโปรเจกต์ผ่าน npm (import ใน `src/main.tsx`) ไม่โหลดจาก Google Fonts
  - เดิมโหลดจาก Google Fonts แต่พอเปิดบนมือถือผ่าน Wi-Fi ที่โหลด Google ไม่ได้ ไอคอนกลายเป็นตัวหนังสือ (เช่น `search`) เพราะฟอนต์ไอคอนแปลงคำเป็นรูป
  - สิ่งที่ต้องแลก: ไฟล์ฟอนต์ไอคอนใหญ่ประมาณ 5 MB (มีไอคอนทุกตัว)
- **Library นอกเหนือจากที่โจทย์กำหนด:**
  - `tailwindcss` + `@tailwindcss/vite`: CSS
  - `material-symbols`, `@fontsource/noto-sans-thai`: ไฟล์ฟอนต์ไอคอนและฟอนต์ไทย
  - `jsdom`: browser จำลองสำหรับ test

## 10. สิ่งที่ยังไม่เสร็จหรือข้อจำกัด

- proxy ใช้ได้เฉพาะตอน dev (ดูข้อ 7) ยังไม่ได้ทำ config สำหรับ deploy
- กฎใน zod (รวมเวลาผ่านแล้ว, ล่วงหน้า 30 วัน, เวลาทำการ 08:00–20:00, ความจุ) ช่วยแจ้งผู้ใช้ก่อนส่งเท่านั้น backend ยังเป็นคนตัดสินสุดท้าย เช่น ห้องไม่ว่าง (ฝั่ง client ไม่รู้), นาฬิกาเครื่องผู้ใช้ไม่ตรง, หรือ admin แก้ความจุห้องหลังโหลดหน้า
- ซ่อนเมนูและหน้า admin เป็นแค่ความสะดวก ถ้าคนที่ไม่ใช่ admin ยิง API เอง backend จะตอบ 403
- ผู้ใช้ที่เลือกเก็บใน `localStorage` ถ้าผู้ใช้คนนั้นถูกลบจากฐานข้อมูล จะได้ข้อความให้เลือกผู้ใช้ใหม่ (401)
- เวลาทำการ 08:00–20:00 กำหนดไว้ 2 ที่ ต้องแก้ให้ตรงกัน: `OPEN_TIME`/`CLOSE_TIME` ใน `src/lib/datetime.ts` (ตาราง, zod, เวลาจบอัตโนมัติ) และ `openHour`/`closeHour` ใน backend `internal/service/business_hours.go`
- ภาพหน้าจอ error (`docs/screenshots/08-error-my-bookings.png`) ได้จากการจำลองให้ `/bookings/me` ตอบ 502 แบบเดียวกับที่ proxy ตอบตอน backend ปิด

## 11. การใช้ AI

**เครื่องมือ:** Claude (Claude Code) และ AI อีกตัวที่ใช้ร่าง `client.ts` ครั้งแรก

| ส่วน | AI ช่วยอะไร | ทำเอง |
|---|---|---|
| setup (Vite, Tailwind, proxy) | บอกคำสั่ง อธิบาย และตรวจ | รันคำสั่งและแก้ config เอง |
| `api/types.ts` | ใบ้และตรวจ | เขียนเอง |
| `api/errors.ts` | เฉลยหลังลองเองหลายรอบ | ตัดสินใจให้ `VALIDATION_ERROR` ใช้ข้อความจาก backend |
| `api/client.ts` | ร่างแรกจาก AI อีกตัว แล้ว Claude เขียนใหม่และอธิบายทีละบรรทัด | ทดสอบ |
| `api/users.ts`, `rooms.ts` (`getAvailableRooms`), `hooks/useUsers.ts` | ให้โค้ดหรือใบ้ | พิมพ์และเขียนเอง |
| หน้าตาทั้งหมด (`components/`, `index.css`, `index.html`) และ component test 3 ไฟล์แรก | **AI เขียนทั้งหมด** (พี่เลี้ยงให้ใช้ AI ทำ UI) | กำหนดธีม ฟอนต์ ไอคอน ช่วงเวลาตาราง |
| ส่วนที่เหลือ: hooks, `lib/`, ต่อทุกหน้ากับ API, test ที่เหลือ, เอกสารนี้ | **AI เขียน** เพื่อให้ทันกำหนดส่ง | ทดสอบ และไล่อ่านทำความเข้าใจทีละไฟล์ |

**ตัวอย่างที่ AI เสนอแล้วไม่ใช้หรือแก้ไข**

1. **`client.ts` ที่ AI อีกตัวร่าง** ใช้ `VITE_API_URL`, อ่านผู้ใช้จาก `localStorage` ตรง ๆ และใช้ `body.error` ที่เป็น `any`
   → แก้เป็น path `/api/v1` คงที่ผ่าน proxy (ถ้าตั้ง `VITE_API_URL` browser จะเรียก `:8080` ตรงแล้วติด CORS), ให้ React เป็นคนบอกผู้ใช้ปัจจุบัน (หน้าจอจะได้เปลี่ยนทันที) และตรวจรูปร่าง error ด้วย type guard แทน `any` ที่โจทย์ห้าม
2. **ข้อความ `VALIDATION_ERROR` แบบตายตัว** "ช่วงเวลาต้องไม่เกิน 7 วัน" ใช้กับทุกฟอร์ม
   → ลบออกจากตารางแปล ให้ใช้ข้อความจาก backend แทน เพราะ error นี้เกิดได้หลายสาเหตุ และข้อความเดิมผิดเมื่อมาจากฟอร์มอื่น เช่น ชื่อห้องยาวเกิน
3. **การแปลงเวลาเป็น ISO ใน `api/rooms.ts`** (ความคิดแรกของเราเอง)
   → ย้ายไปที่หน้าและ `lib/datetime.ts` เพราะชั้น api ควรรับค่าตามภาษาของ backend และไม่ควรรู้จักฟอร์ม
