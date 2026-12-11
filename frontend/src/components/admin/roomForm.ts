import type { RoomStatus } from '../../api/types.ts'

// ค่าจากฟอร์มเพิ่ม/แก้ห้อง เป็น string (capacity ด้วย) คุณตรวจด้วย zod ก่อนส่ง POST/PATCH /rooms
// แยกไว้ไฟล์นี้เพราะไฟล์ component ควร export แค่ component (กฎ react-refresh ของ ESLint)
export type RoomFormValues = {
  name: string
  building: string
  floor: string
  capacity: string
  status: RoomStatus
}

// ค่าเริ่มต้นตอนเปิดป๊อปอัป "เพิ่มห้อง"
export const EMPTY_ROOM_FORM: RoomFormValues = {
  name: '',
  building: '',
  floor: '',
  capacity: '',
  status: 'active',
}
