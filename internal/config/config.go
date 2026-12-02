package config

import (
	"errors"
	"fmt"
	"os"
)

// Config เก็บค่าตั้งค่าทั้งหมดที่อ่านจาก environment variable
type Config struct {
	DBHost     string
	DBPort     string
	DBUser     string
	DBPassword string
	DBName     string
}

// Load อ่านค่าจาก environment variable
// ค่าที่ไม่ใช่ความลับมี default ส่วนรหัสผ่านต้องตั้งเสมอ
func Load() (*Config, error) {
	cfg := &Config{
		DBHost:     getEnv("DB_HOST", "localhost"),
		DBPort:     getEnv("DB_PORT", "5432"),
		DBUser:     getEnv("DB_USER", "booking"),
		DBPassword: os.Getenv("DB_PASSWORD"),
		DBName:     getEnv("DB_NAME", "meeting_room"),
	}
	if cfg.DBPassword == "" {
		return nil, errors.New("DBPassword is required")
	}
	return cfg, nil
}

// DSN ประกอบข้อความเชื่อมต่อ PostgreSQL สำหรับ GORM
func (c *Config) DSN() string {
	return fmt.Sprintf(
		"host=%s port=%s user=%s password=%s dbname=%s sslmode=disable TimeZone=UTC", c.DBHost, c.DBPort, c.DBUser, c.DBPassword, c.DBName,
	)
}

// getEnv คืนค่าของ key ถ้ามีและไม่ว่าง ไม่อย่างนั้นคืน def
func getEnv(key, def string) string {
	if v := os.Getenv(key); v != "" {
		return v
	}
	return def
}
