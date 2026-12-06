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

func bookingToDomain(m BookingModel) domain.Booking {
	return domain.Booking{
		ID:          m.ID,
		RoomID:      m.RoomID,
		UserID:      m.UserID,
		Title:       m.Title,
		Attendees:   m.Attendees,
		StartTime:   m.StartTime,
		EndTime:     m.EndTime,
		Status:      domain.BookingStatus(m.Status),
		CancelledAt: m.CancelledAt,
		CancelledBy: m.CancelledBy,
		CreatedAt:   m.CreatedAt,
		UpdatedAt:   m.UpdatedAt,
	}
}

func bookingFromDomain(b *domain.Booking) BookingModel {
	return BookingModel{
		ID:          b.ID,
		RoomID:      b.RoomID,
		UserID:      b.UserID,
		Title:       b.Title,
		Attendees:   b.Attendees,
		StartTime:   b.StartTime,
		EndTime:     b.EndTime,
		Status:      string(b.Status),
		CancelledAt: b.CancelledAt,
		CancelledBy: b.CancelledBy,
		CreatedAt:   b.CreatedAt,
		UpdatedAt:   b.UpdatedAt,
	}
}
