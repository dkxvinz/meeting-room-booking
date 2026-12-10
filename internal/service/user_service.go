package service

import (
	"context"

	"github.com/kalab/meeting-room-booking/internal/domain"
	"github.com/kalab/meeting-room-booking/internal/repository"
)

// UserService จัดการข้อมูลผู้ใช้
type UserService struct {
	users repository.UserRepository
}

func NewUserService(users repository.UserRepository) *UserService {
	return &UserService{users: users}
}

func (s *UserService) List(ctx context.Context) ([]domain.User, error) {
	return s.users.List(ctx)
}
