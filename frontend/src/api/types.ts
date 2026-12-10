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


// Generic <T>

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