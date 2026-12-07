package handler

import (
	"errors"
	"log"

	"github.com/gofiber/fiber/v3"
	"github.com/kalab/meeting-room-booking/internal/domain"
)

// ErrorHandler แปลง error ทุกชนิดเป็น JSON รูปแบบเดียวกัน
func ErrorHandler(c fiber.Ctx, err error) error {
	// 1. error ที่เราสร้างเอง เช่น ErrForbidden
	var appErr *domain.AppError
	if errors.As(err, &appErr) {
		return writeError(c, appErr.HTTPStatus, appErr.Code, appErr.Message)
	}

	// 2. error จาก Fiber เช่น ไม่มี URL นี้ (404)
	var fiberErr *fiber.Error
	if errors.As(err, &fiberErr) && fiberErr.Code < 500 {
		return writeError(c, fiberErr.Code, "REQUEST_ERROR", fiberErr.Message)
	}

	// 3. error ที่ไม่คาดคิด: เก็บรายละเอียดไว้ใน log ไม่ส่งให้ผู้ใช้
	log.Printf("%s %s:%v", c.Method(), c.Path(), err)
	e := domain.ErrInternalServerError
	return writeError(c, e.HTTPStatus, e.Code, e.Message)
}

// writeError ตอบ {"error":{"code":"...","message":"..."}}
func writeError(c fiber.Ctx, status int, code, message string) error {
	return c.Status(status).JSON(fiber.Map{
		"error": fiber.Map{"code": code, "message": message},
	})
}
