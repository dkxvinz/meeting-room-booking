package postgres

import "github.com/kalab/meeting-room-booking/internal/domain"

func userToDomain(m UserModel) domain.User {
	return domain.User{
		ID:        m.ID,
		Name:      m.Name,
		Email:     m.Email,
		Role:      domain.Role(m.Role),
		CreatedAt: m.CreatedAt,
	}
}

func roomToDomain(m RoomModel) domain.Room {
	return domain.Room{
		ID:        m.ID,
		Name:      m.Name,
		Building:  m.Building,
		Floor:     m.Floor,
		Capacity:  m.Capacity,
		Status:    domain.RoomStatus(m.Status),
		CreatedAt: m.CreatedAt,
		UpdatedAt: m.UpdatedAt,
	}
}

func roomFromDomain(r *domain.Room) RoomModel {
	return RoomModel{
		ID:        r.ID,
		Name:      r.Name,
		Building:  r.Building,
		Floor:     r.Floor,
		Capacity:  r.Capacity,
		Status:    string(r.Status), // Role/RoomStatus → string
		CreatedAt: r.CreatedAt,
		UpdatedAt: r.UpdatedAt,
	}
}
