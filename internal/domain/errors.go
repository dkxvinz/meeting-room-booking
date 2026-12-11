package domain

import "net/http"

type AppError struct {
	Code       string // รหัสให้โปรแกรมอ่าน เช่น "ROOM_NOT_AVAILABLE"
	Message    string // ข้อความให้คนอ่าน เช่น "ห้องไม่ว่างในช่วงเวลาที่เลือก"
	HTTPStatus int    // เช่น 409
}

func (e *AppError) Error() string {
	return e.Code + ": " + e.Message
}

// WithMessage สร้าง AppError ตัวใหม่ที่มี code และ status เดิมแต่ข้อความใหม่
// ไม่แก้ตัวแปรกลาง เพราะทุก request ใช้ร่วมกัน
func (e *AppError) WithMessage(msg string) *AppError {
	return &AppError{
		Code:       e.Code,
		Message:    msg,
		HTTPStatus: e.HTTPStatus,
	}
}

// Is ทำให้ errors.Is เทียบ AppError ด้วย Code แทนการเทียบ pointer
// จึงยังใช้ได้แม้ error ถูกสร้างใหม่ด้วย WithMessage
func (e *AppError) Is(target error) bool {
	t, ok := target.(*AppError)
	return ok && t.Code == e.Code
}

var (
	ErrValidation = &AppError{
		Code:       "VALIDATION_ERROR",
		Message:    "ข้อมูลไม่ถูกต้อง",
		HTTPStatus: http.StatusBadRequest}

	ErrUnauthenticated = &AppError{
		Code:       "UNAUTHENTICATED",
		Message:    "ไม่มี X-User-ID หรือไม่พบผู้ใช้",
		HTTPStatus: http.StatusUnauthorized}

	ErrForbidden = &AppError{
		Code:       "FORBIDDEN",
		Message:    "ไม่มีสิทธิ์ทำรายการนี้",
		HTTPStatus: http.StatusForbidden}

	ErrInternalServerError = &AppError{
		Code:       "INTERNAL_SERVER_ERROR",
		Message:    "พบข้อผิดพลาดภายในเซิร์ฟเวอร์",
		HTTPStatus: http.StatusInternalServerError}

	ErrRoomNotFound = &AppError{
		Code:       "ROOM_NOT_FOUND",
		Message:    "ไม่พบห้อง",
		HTTPStatus: http.StatusNotFound,
	}

	ErrBookingNotFound = &AppError{
		Code:       "BOOKING_NOT_FOUND",
		Message:    "ไม่พบการจอง",
		HTTPStatus: http.StatusNotFound,
	}

	ErrRoomNameTaken = &AppError{
		Code:       "ROOM_NAME_TAKEN",
		Message:    "อาคารนี้ มีห้องชื่อนี้แล้ว",
		HTTPStatus: http.StatusConflict,
	}

	ErrRoomNotAvailable = &AppError{
		Code:       "ROOM_NOT_AVAILABLE",
		Message:    "ห้องไม่ว่างในช่วงเวลาที่เลือก",
		HTTPStatus: http.StatusConflict,
	}

	ErrUserNotFound = &AppError{
		Code:       "USER_NOT_FOUND",
		Message:    "ไม่พบผู้ใช้",
		HTTPStatus: http.StatusNotFound,
	}
	ErrRoomInactive = &AppError{
		Code:       "ROOM_INACTIVE",
		Message:    "ห้องนี้ปิดใช้งาน",
		HTTPStatus: http.StatusUnprocessableEntity,
	}

	ErrCapacityExceeded = &AppError{
		Code:       "CAPACITY_EXCEEDED",
		Message:    "จำนวนผู้เข้าร่วมเกินความจุของห้อง",
		HTTPStatus: http.StatusUnprocessableEntity,
	}

	ErrBookingInPast = &AppError{
		Code:       "BOOKING_IN_PAST",
		Message:    "ไม่สามารถจองเวลาที่ผ่านไปแล้ว",
		HTTPStatus: http.StatusUnprocessableEntity,
	}

	ErrInvalidDuration = &AppError{
		Code:       "INVALID_DURATION",
		Message:    "ระยะเวลาจองต้องอยู่ระหว่าง 30 นาทีถึง 4 ชั่วโมง",
		HTTPStatus: http.StatusUnprocessableEntity,
	}

	ErrBookingTooFarAhead = &AppError{
		Code:       "BOOKING_TOO_FAR_AHEAD",
		Message:    "จองล่วงหน้าได้ไม่เกิน 30 วัน",
		HTTPStatus: http.StatusUnprocessableEntity,
	}

	ErrOutsideBusinessHours = &AppError{ // เวลาเริ่ม/จบไม่อยู่ใน 08:00–20:00 เวลาไทย
		Code:       "OUTSIDE_BUSINESS_HOURS",
		Message:    "จองได้เฉพาะเวลา 08:00–20:00 น.",
		HTTPStatus: http.StatusUnprocessableEntity,
	}

	ErrBookingAlreadyStarted = &AppError{
		Code:       "BOOKING_ALREADY_STARTED",
		Message:    "ยกเลิกไม่ได้เพราะถึงเวลาเริ่มแล้ว",
		HTTPStatus: http.StatusUnprocessableEntity,
	}

	ErrBookingAlreadyCancelled = &AppError{ //ขอยกเลิกสิ่งที่ถูกยกเลิกไปแล้ว
		Code:       "BOOKING_ALREADY_CANCELLED",
		Message:    "การจองนี้ถูกยกเลิกไปแล้ว",
		HTTPStatus: http.StatusConflict,
	}
)
