package config

import (
	"os"
	"strings"
)

type Config struct {
	AppEnv             string
	Port               string
	DBDriver           string
	DatabaseURL        string
	JWTSecret          string
	CookieSecure       bool
	CORSAllowedOrigins []string
	AdminEmail         string
	AdminPassword      string
	S3Endpoint         string
	S3PublicURL        string
	S3AccessKey        string
	S3SecretKey        string
	S3Bucket           string
	S3UseSSL           bool
	LocalUploadDir     string
	TelegramBotToken   string
	TelegramChatID     string
}

func Load() Config {
	originsRaw := getEnv("CORS_ALLOWED_ORIGINS", "http://localhost:3000")
	origins := make([]string, 0)
	for _, o := range strings.Split(originsRaw, ",") {
		trimmed := strings.TrimSpace(o)
		if trimmed != "" {
			origins = append(origins, trimmed)
		}
	}

	return Config{
		AppEnv:             getEnv("APP_ENV", "development"),
		Port:               getEnv("PORT", "8080"),
		DBDriver:           getEnv("DB_DRIVER", "postgres"),
		DatabaseURL:        getEnv("DATABASE_URL", "postgres://stroymeb:stroymeb_secret@localhost:5432/stroymeb?sslmode=disable"),
		JWTSecret:          getEnv("JWT_SECRET", "dev-insecure-jwt-secret-change-in-production"),
		CookieSecure:       strings.EqualFold(getEnv("COOKIE_SECURE", "false"), "true"),
		CORSAllowedOrigins: origins,
		AdminEmail:         getEnv("ADMIN_EMAIL", "admin@stroymeb.kz"),
		AdminPassword:      getEnv("ADMIN_PASSWORD", "ChangeMe123!"),
		S3Endpoint:         getEnv("S3_ENDPOINT", ""),
		S3PublicURL:        getEnv("S3_PUBLIC_URL", "http://localhost:8080"),
		S3AccessKey:        getEnv("S3_ACCESS_KEY", ""),
		S3SecretKey:        getEnv("S3_SECRET_KEY", ""),
		S3Bucket:           getEnv("S3_BUCKET", "stroymeb-uploads"),
		S3UseSSL:           strings.EqualFold(getEnv("S3_USE_SSL", "false"), "true"),
		LocalUploadDir:     getEnv("LOCAL_UPLOAD_DIR", "./uploads"),
		TelegramBotToken:   getEnv("TELEGRAM_BOT_TOKEN", ""),
		TelegramChatID:     getEnv("TELEGRAM_CHAT_ID", ""),
	}
}

func getEnv(key, fallback string) string {
	if val, ok := os.LookupEnv(key); ok {
		return val
	}
	return fallback
}
