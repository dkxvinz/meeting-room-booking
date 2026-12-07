package handler

import (
	"errors"
	"strconv"

	"github.com/gofiber/fiber/v3"
	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/repository"
)

// userKey คือชื่อที่ใช้เก็บผู้ใช้ไว้ใน request
const userKey = "user"

// Auth ตรวจ X-User-ID แล้วเก็บผู้ใช้ไว้ให้ handler ใช้ต่อ
func Auth(users repository.UserRepository) fiber.Handler {
	return func(c fiber.Ctx) error {
		// 1. อ่าน header แล้วแปลงเป็นตัวเลข
		id, err := strconv.ParseUint(c.Get("X-User-ID"), 10, 32)
		if err != nil {
			return domain.ErrUnauthenticated
		}

		// 2. หาผู้ใช้ในฐานข้อมูล
		user, err := users.FindByID(c.Context(), uint(id))
		if errors.Is(err, domain.ErrUserNotFound) {
			return domain.ErrUnauthenticated
		}
		if err != nil {
			return err
		}

		// 3. เก็บผู้ใช้ไว้ แล้วไปต่อ
		c.Locals(userKey, *user)
		return c.Next()
	}
}

// currentUser คืนผู้ใช้ที่ Auth เก็บไว้
func currentUser(c fiber.Ctx) domain.User {
	return fiber.Locals[domain.User](c, userKey)
}

// Me คืนข้อมูลของผู้ใช้ที่เรียก API
func Me(c fiber.Ctx) error {
	user := currentUser(c)
	return c.JSON(fiber.Map{"id": user.ID, "name": user.Name, "role": user.Role})
}
