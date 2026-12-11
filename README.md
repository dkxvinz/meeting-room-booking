# ระบบจองห้องประชุม

## 1. ภาพรวม

API สำหรับจองห้องประชุมภายในบริษัท พนักงานค้นหาห้องว่าง จองห้อง ดูและยกเลิกการจองของตัวเองได้ ส่วน admin เพิ่ม แก้ไข และปิดใช้งานห้อง รวมถึงยกเลิกการจองของคนอื่นได้ ระบบป้องกันการจองห้องเดียวกันในเวลาที่ซ้อนกัน แม้มีหลายคนจองพร้อมกัน

ใช้ Go, Fiber v3, GORM และ PostgreSQL

หน้าเว็บ (React + TypeScript) อยู่ในโฟลเดอร์ `frontend/` ดูวิธีรันใน [frontend/README.md](frontend/README.md)

เอกสาร: [ERD](docs/erd.md) ([รูป](docs/erd.png)) · [ฐานข้อมูล](docs/database.md) · [Schema](docs/schema.md) · [API Spec](docs/api-spec.md) · [ตัวอย่าง request](docs/requests.http)

## 2. สิ่งที่ต้องติดตั้งก่อน

| โปรแกรม | เวอร์ชันที่ใช้ | ใช้ทำอะไร |
|---|---|---|
| Git | 2.x | clone โปรเจกต์ |
| Docker Desktop (มี Docker Compose) | Docker 28.3.3 | รัน API และ PostgreSQL 17 |
| Go | 1.27.4 | รัน test |
| VS Code + REST Client | ล่าสุด | กดยิง `docs/requests.http` (ไม่บังคับ) |

## 3. วิธีรัน

เปิด Docker Desktop แล้วรันทีละบรรทัดใน PowerShell

```powershell
git clone https://github.com/dkxvinz/meeting-room-booking.git
cd meeting-room-booking
Copy-Item .env.example .env
docker compose up -d --build
curl.exe http://localhost:8080/health
curl.exe -H "X-User-ID: 1" http://localhost:8080/api/v1/rooms
```

ระบบสร้างตารางและ seed ให้เองตอนเริ่ม และรันซ้ำได้

- หยุดระบบ: `docker compose down`
- ล้างข้อมูลทั้งหมดแล้วเริ่มใหม่: `docker compose down -v` แล้ว `docker compose up -d --build`
- ถ้า port 5432 ถูกใช้อยู่ ให้เปลี่ยน `DB_PORT` ใน `.env` เช่น `5433`

## 4. วิธีรัน test

Unit test ไม่ต้องใช้ฐานข้อมูล

```powershell
go test ./...
go test -cover ./internal/...   # ดู coverage
```

| ไฟล์ | ทดสอบอะไร | coverage |
|---|---|---|
| `internal/service/booking_service_test.go`, `booking_rules_test.go` | กฎการจองทุกข้อ (ข้อมูลผิด, ย้อนหลัง, 30 นาที–4 ชั่วโมงรวมค่าขอบ, ล่วงหน้า 30 วัน, เวลาทำการ 08:00–20:00 เวลาไทยรวมค่าขอบและเวลาที่ส่งมาเป็น UTC, ห้องปิด/ไม่พบ, ความจุ), ยกเลิก (เจ้าของ, admin, คนอื่น, ยกเลิกซ้ำ, เริ่มแล้ว, ชนกันตอนยกเลิก), แบ่งหน้า, ช่วงตาราง 7 วัน | service 96.7% |
| `internal/service/room_service_test.go` | สิทธิ์ admin, ตรวจข้อมูลห้องรวมค่าขอบ, ชื่อซ้ำ, แก้เฉพาะช่องที่ส่งมา, ปิดใช้งาน, ค้นห้องว่าง | |
| `internal/handler/api_test.go` | ยิง HTTP จริงเข้า route ชุดเดียวกับ `main.go` (`handler.NewApp`) โดยใช้ repository ปลอมในหน่วยความจำ: `X-User-ID`/401, status code และ error code ทุก endpoint, รูป JSON, `/users` ไม่ส่งอีเมล, ตารางไม่ส่งหัวข้อของคนอื่น, error ภายในไม่หลุดออกไป | handler 94.4% |

ส่วนที่ coverage เป็น 0%: `cmd/api` (แค่ประกอบชั้น), `config`, และ `repository/postgres` (ทดสอบกับฐานข้อมูลจริงด้านล่าง)

ทดสอบจองพร้อมกัน 20 request กับ PostgreSQL จริง (ต้องรันระบบตามข้อ 3 ก่อน)

```powershell
$env:RUN_DB_TEST="1"
go test -count=1 -v ./internal/repository/postgres
Remove-Item Env:RUN_DB_TEST
```

## 5. Environment variables

| ชื่อ | ความหมาย | ค่า default |
|---|---|---|
| DB_HOST | ที่อยู่ฐานข้อมูล (ใน Docker Compose ใช้ `db` ให้อัตโนมัติ) | localhost |
| DB_PORT | port ฐานข้อมูลบนเครื่อง | 5432 |
| DB_USER | ชื่อผู้ใช้ฐานข้อมูล | booking |
| DB_PASSWORD | รหัสผ่านฐานข้อมูล | ไม่มี ต้องตั้งเอง (`.env.example` ใช้ `change_me`) |
| DB_NAME | ชื่อฐานข้อมูล | meeting_room |

## 6. โครงสร้างโปรเจกต์

| โฟลเดอร์ | หน้าที่ |
|---|---|
| `cmd/api` | จุดเริ่มโปรแกรม: โหลด config ต่อฐานข้อมูล แล้วเปิด server |
| `internal/config` | อ่านค่าจาก environment |
| `internal/domain` | struct หลักและ error ของระบบ |
| `internal/handler` | รับ request เรียก service แล้วตอบกลับเป็น JSON · `routes.go` ประกอบชั้นและกำหนด route ทั้งหมด |
| `internal/service` | ตรวจข้อมูล สิทธิ์ และกฎการจอง |
| `internal/repository` | interface และโค้ดที่อ่านเขียน PostgreSQL ด้วย GORM |
| `docs` | เอกสาร |
| `frontend` | หน้าเว็บ React + TypeScript (ดู [frontend/README.md](frontend/README.md)) |

ลำดับการทำงาน: handler → service → repository → PostgreSQL

## 7. ผู้ใช้สำหรับทดสอบ

ส่ง id ใน header `X-User-ID`

| id | ชื่อ | role |
|---|---|---|
| 1 | Somchai | employee |
| 2 | Suda | employee |
| 3 | Weenai | employee |
| 4 | Suchat | employee |
| 5 | Admin1 | admin |
| 6 | Admin2 | admin |

## 8. Assumption
- ใช้ `schema.md` แทน `schema.sql` ตามที่ได้รับอนุญาตให้ใช้ไฟล์ `.md` ส่วน ERD มีทั้ง `erd.png` และ `erd.md` (ดู unique และ check ได้ใน `erd.md`)
- ชื่อห้องห้ามซ้ำในอาคารเดียวกัน แต่ต่างอาคารซ้ำได้ เพราะแยกกันได้ด้วยชื่ออาคาร
- `floor` เป็นข้อความ เพื่อรองรับชั้นแบบ `B1` หรือ `G`
- ความจุห้องอยู่ระหว่าง 1 ถึง 1000 คน เพื่อกันการกรอกผิดและตัวเลขที่ใหญ่เกินฐานข้อมูลเก็บได้
- จองต่อกันพอดีได้ เช่น 10:00–11:00 และ 11:00–12:00 เพราะเวลาไม่ได้ทับกัน
- จองได้เฉพาะเวลาทำการ 08:00–20:00 ตามเวลาไทย (เริ่มไม่ก่อน 08:00 จบไม่เกิน 20:00 วันเดียวกัน) ไม่งั้นได้ `422 OUTSIDE_BUSINESS_HOURS` · ใช้ UTC+7 คงที่ (`time.FixedZone`) เพราะไทยไม่มีเวลาออมแสง และไม่ต้องพึ่งฐานข้อมูล timezone ของเครื่อง
- `from` และ `to` ของการจองของฉันกรองตามเวลาเริ่ม เพื่อให้เข้าใจง่าย และแสดงรายการที่ยกเลิกด้วยเพื่อให้ดูประวัติได้
- ปิดห้องแล้ว การจองเดิมยังอยู่ แต่จองใหม่ไม่ได้ เพราะโจทย์ไม่ได้ให้ยกเลิกการจองเดิมอัตโนมัติ

## 9. สิ่งที่ยังไม่เสร็จหรือข้อจำกัด

- `X-User-ID` ปลอมได้ เพราะระบบเชื่อเลขที่ส่งมาโดยไม่มีการ login ถ้าใช้จริงต้องเพิ่มการยืนยันตัวตน เช่น JWT
- ถ้าส่ง id ใหญ่เกินที่ฐานข้อมูลเก็บได้ (เช่น `room_id` 18446744073709551615) จะได้ 500 แทน 4xx
- test ของ repository กับฐานข้อมูลจริงมีแค่การจองพร้อมกัน ส่วน SQL อื่น (ค้นห้องว่าง, กรอง, แบ่งหน้า) ทดสอบด้วยมือผ่าน `docs/requests.http` และหน้าเว็บ
- `GET /api/v1/users` เรียกได้โดยไม่ส่ง `X-User-ID` เพราะหน้าเว็บต้องได้รายชื่อก่อนผู้ใช้จะเลือกตัวเอง (ข้อมูลมีแค่ id, ชื่อ, role)
- ความรู้ของคนทำโปรเจคที่ยังไม่แม่น
## 10. การใช้ AI

**เครื่องมือ:** Claude (Claude Code)

| ส่วน | AI ช่วยอะไร | ทำเอง |
|---|---|---|
| วางแผนและออกแบบ | เสนอลำดับงาน อธิบายแนวคิด | ถามเหตุผลและเลือกแนวทาง |
| repository, service, handler | ให้โครงโค้ดแบบเว้นช่อง ใบ้ ตรวจ และเฉลยบางฟังก์ชัน | เติมโค้ด แก้ตามที่ตรวจเจอ รันและทดสอบ |
| test | ให้โครง test และ mock และเฉลยบางส่วน | เติมค่าทดสอบและรัน |
| test เพิ่มเติม 2026-12-11 (`booking_rules_test.go`, `room_service_test.go`, `internal/handler/*_test.go`) และย้าย route ไป `handler/routes.go` | **AI เขียนทั้งหมด** เพื่อให้ทันกำหนดส่ง | รัน และอ่านทำความเข้าใจ |
| เอกสารใน `docs` | ร่างโครงและเนื้อหาส่วนใหญ่ และช่วยตรวจ | เติมเหตุผลบางส่วนและแก้ไข |
| README | เขียนให้ทั้งไฟล์ | อ่านตรวจ |
| API เพิ่มเติมสำหรับหน้าเว็บ (`/users`, `/bookings`) | ใบ้และตรวจ ชี้ปัญหาลำดับ route กับ Auth | เขียน handler, service, repository เอง |
| frontend | ดู [frontend/README.md](frontend/README.md) ข้อ 11 | |

**ส่วนที่เขียนเองทั้งหมดโดยไม่ใช้ AI:** ไม่มี ทุกส่วนมี AI ช่วยแนะนำ เขียน หรือตรวจ

**ตัวอย่างที่ AI เสนอแล้วไม่ใช้หรือแก้ไข**

1. **ชนิดของ capacity และ attendees:** AI ไม่ได้ระบุ type ใน GORM tag จึงแก้โดยเพิ่ม `type:integer` เพราะถ้าไม่ระบุ GORM จะสร้าง `int` เป็น `bigint` ซึ่งไม่ตรงกับ ERD
2. **แปลงไฟล์เป็น LF และเพิ่ม `.gitattributes`:** ไม่ทำ เพราะ Go ทำงานกับ CRLF ได้ปกติ และ Git บนเครื่องแปลงเป็น LF ตอน commit อยู่แล้ว