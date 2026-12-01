package main

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"os"
	"os/signal"
	"strings"
	"syscall"
	"time"

	"stroymeb/backend/internal/config"
	"stroymeb/backend/internal/database"
	"stroymeb/backend/internal/handler"
	"stroymeb/backend/internal/middleware"
	"stroymeb/backend/internal/notifier"
	"stroymeb/backend/internal/repository"
	"stroymeb/backend/internal/repository/memory"
	"stroymeb/backend/internal/repository/postgres"
	"stroymeb/backend/internal/service"
	"stroymeb/backend/internal/storage"
)

func main() {
	cfg := config.Load()

	var logHandler slog.Handler
	if strings.EqualFold(cfg.AppEnv, "production") {
		logHandler = slog.NewJSONHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelInfo})
	} else {
		logHandler = slog.NewTextHandler(os.Stdout, &slog.HandlerOptions{Level: slog.LevelDebug})
	}
	logger := slog.New(logHandler)

	var store repository.Store
	if strings.EqualFold(cfg.DBDriver, "memory") {
		memStore, err := memory.NewSeeded(cfg.AdminEmail, cfg.AdminPassword)
		if err != nil {
			logger.Error("failed to initialize in-memory store", "error", err)
			os.Exit(1)
		}
		store = memStore
		logger.Info("using seeded in-memory store (DB_DRIVER=memory)")
	} else {
		initCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
		pool, err := database.NewPool(initCtx, cfg.DatabaseURL)
		cancel()
		if err != nil {
			logger.Error("failed to connect to PostgreSQL", "error", err)
			os.Exit(1)
		}
		store = postgres.New(pool)
		logger.Info("connected to PostgreSQL")
	}
	defer store.Close()

	var uploader storage.Uploader
	localUploadDir := ""
	if cfg.S3Endpoint != "" && cfg.S3AccessKey != "" && cfg.S3SecretKey != "" {
		s3Up, err := storage.NewS3Uploader(
			cfg.S3Endpoint,
			cfg.S3AccessKey,
			cfg.S3SecretKey,
			cfg.S3Bucket,
			cfg.S3PublicURL,
			cfg.S3UseSSL,
		)
		if err != nil {
			logger.Error("failed to initialize S3 uploader", "error", err)
			os.Exit(1)
		}
		uploader = s3Up
		logger.Info("S3/MinIO uploader enabled", "endpoint", cfg.S3Endpoint, "bucket", cfg.S3Bucket)
	} else {
		localUp, err := storage.NewLocalUploader(cfg.LocalUploadDir, cfg.S3PublicURL)
		if err != nil {
			logger.Error("failed to initialize local uploader", "error", err)
			os.Exit(1)
		}
		uploader = localUp
		localUploadDir = cfg.LocalUploadDir
		logger.Info("local file uploader enabled", "dir", cfg.LocalUploadDir)
	}

	tgNotifier := notifier.NewTelegram(cfg.TelegramBotToken, cfg.TelegramChatID, logger)
	calcService := service.NewCalculatorService(store)
	leadService := service.NewLeadService(store, tgNotifier, logger)
	authService := service.NewAuthService(store, cfg.JWTSecret, 24*time.Hour)

	leadLimiter := middleware.NewRateLimiter(5, 10*time.Minute)

	router := handler.NewRouter(handler.RouterDeps{
		Public:         handler.NewPublicHandler(store, calcService, leadService, logger),
		Auth:           handler.NewAuthHandler(authService, cfg.CookieSecure, logger),
		Admin:          handler.NewAdminHandler(store, leadService, uploader, logger),
		AuthService:    authService,
		LeadLimiter:    leadLimiter,
		AllowedOrigins: cfg.CORSAllowedOrigins,
		LocalUploadDir: localUploadDir,
	})

	srv := &http.Server{
		Addr:              ":" + cfg.Port,
		Handler:           router,
		ReadHeaderTimeout: 10 * time.Second,
		ReadTimeout:       20 * time.Second,
		WriteTimeout:      25 * time.Second,
		IdleTimeout:       60 * time.Second,
	}

	errCh := make(chan error, 1)
	go func() {
		logger.Info("API server starting", "addr", srv.Addr, "env", cfg.AppEnv)
		if err := srv.ListenAndServe(); err != nil && !errors.Is(err, http.ErrServerClosed) {
			errCh <- err
		}
	}()

	sigCh := make(chan os.Signal, 1)
	signal.Notify(sigCh, syscall.SIGINT, syscall.SIGTERM)

	select {
	case err := <-errCh:
		logger.Error("server error", "error", err)
		os.Exit(1)
	case sig := <-sigCh:
		logger.Info("shutdown signal received", "signal", sig.String())
	}

	shutdownCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
	defer cancel()
	if err := srv.Shutdown(shutdownCtx); err != nil {
		logger.Error("graceful shutdown failed", "error", err)
		os.Exit(1)
	}
	logger.Info("server stopped gracefully")
}
