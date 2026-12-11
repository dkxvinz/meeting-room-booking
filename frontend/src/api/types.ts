export type UserRole = "employee" | "admin";
export type RoomStatus = "active" | "inactive";
export type BookingStatus = "active" | "cancelled";

export interface User {
  id: number;
  name: string;
  role: UserRole;
}

export interface Room {
  id: number;
  name: string;
  building: string;
  floor: string;
  capacity: number;
  status: RoomStatus;
}

export interface Booking {
  id: number;
  room_id: number;
  user_id: number;
  title: string;
  attendees: number;
  start_time: string;
  end_time: string;
  status: BookingStatus;
}

// การจองจาก GET /bookings (ตารางการใช้ห้อง) มีแค่ 4 field เพราะเป็นการจองของคนอื่น
export type ScheduleBooking = Pick<Booking, "id" | "room_id" | "start_time" | "end_time">;

// body ของ POST /rooms และ PATCH /rooms/:id
export interface RoomInput {
  name: string;
  building: string;
  floor: string;
  capacity: number;
  status: RoomStatus;
}

// body ของ POST /bookings (เวลาเป็น ISO 8601)
export interface BookingInput {
  room_id: number;
  title: string;
  attendees: number;
  start_time: string;
  end_time: string;
}

// ใช้กับรายการไม่แบ่งหน้า
export interface ApiResponse<T> {
  data: T;
}

// แบบแบ่งหน้า 
// PaginatedResponseใช้กับ GET /bookings/me เท่านั้น
export interface PaginatedResponse<T> {
  data: T[];
  meta: {
    page: number;
    page_size: number;
    total: number;
  };
}


// error body
export interface ErrorInfo {
  code: string,
  message: string,
}
export interface ErrorResponse {
  error: ErrorInfo,
}