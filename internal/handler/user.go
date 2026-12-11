package handler

import (
	"github.com/gofiber/fiber/v3"
	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/service"
)

// UserHandler รับ request เกี่ยวกับผู้ใช้
type UserHandler struct {
	users *service.UserService
}

func NewUserHandler(users *service.UserService) *UserHandler {
	return &UserHandler{users: users}
}

// userResponse คือหน้าตา JSON ของผู้ใช้ที่ส่งให้ frontend
type userResponse struct {
	ID   uint        `json:"id"`
	Name string      `json:"name"`
	Role domain.Role `json:"role"`
}

func toUserResponse(u domain.User) userResponse {
	return userResponse{
		ID:   u.ID,
		Name: u.Name,
		Role: u.Role,
	}
}

func toUserResponses(users []domain.User) []userResponse {
	res := make([]userResponse, 0, len(users))
	for _, u := range users {
		res = append(res, toUserResponse(u))
	}
	return res
}

// List ตอบ GET /api/v1/users
func (h *UserHandler) List(c fiber.Ctx) error {
	users, err := h.users.List(c.Context())
	if err != nil {
		return err
	}
	return c.JSON(fiber.Map{"data": toUserResponses(users)})
}
