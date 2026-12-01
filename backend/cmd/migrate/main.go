package main

import (
	"context"
	"fmt"
	"log/slog"
	"os"
	"path/filepath"
	"sort"
	"strings"
	"time"

	"stroymeb/backend/internal/config"
	"stroymeb/backend/internal/database"
)

func main() {
	logger := slog.New(slog.NewTextHandler(os.Stdout, nil))
	direction := "up"
	if len(os.Args) > 1 {
		direction = strings.ToLower(os.Args[1])
	}
	if direction != "up" && direction != "down" {
		logger.Error("invalid migration direction; expected 'up' or 'down'", "direction", direction)
		os.Exit(1)
	}

	cfg := config.Load()
	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	pool, err := database.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		logger.Error("failed to connect to postgres", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	_, err = pool.Exec(ctx, `
		CREATE TABLE IF NOT EXISTS schema_migrations (
			version TEXT PRIMARY KEY,
			applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
		)`)
	if err != nil {
		logger.Error("failed to create schema_migrations table", "error", err)
		os.Exit(1)
	}

	migrationsDir := "migrations"
	entries, err := os.ReadDir(migrationsDir)
	if err != nil {
		logger.Error("failed to read migrations directory", "error", err)
		os.Exit(1)
	}

	suffix := fmt.Sprintf(".%s.sql", direction)
	files := make([]string, 0)
	for _, e := range entries {
		if !e.IsDir() && strings.HasSuffix(e.Name(), suffix) {
			files = append(files, e.Name())
		}
	}
	sort.Strings(files)
	if direction == "down" {
		for i, j := 0, len(files)-1; i < j; i, j = i+1, j-1 {
			files[i], files[j] = files[j], files[i]
		}
	}

	for _, name := range files {
		version := strings.TrimSuffix(name, suffix)
		var already bool
		err := pool.QueryRow(ctx, `SELECT EXISTS(SELECT 1 FROM schema_migrations WHERE version = $1)`, version).Scan(&already)
		if err != nil {
			logger.Error("check migration version failed", "version", version, "error", err)
			os.Exit(1)
		}
		if direction == "up" && already {
			logger.Info("skipping already applied migration", "version", version)
			continue
		}
		if direction == "down" && !already {
			logger.Info("skipping unapplied migration", "version", version)
			continue
		}

		sqlBytes, err := os.ReadFile(filepath.Join(migrationsDir, name))
		if err != nil {
			logger.Error("failed to read migration file", "file", name, "error", err)
			os.Exit(1)
		}

		tx, err := pool.Begin(ctx)
		if err != nil {
			logger.Error("failed to begin tx", "error", err)
			os.Exit(1)
		}
		if _, err := tx.Exec(ctx, string(sqlBytes)); err != nil {
			_ = tx.Rollback(ctx)
			logger.Error("migration execution failed", "file", name, "error", err)
			os.Exit(1)
		}
		if direction == "up" {
			_, err = tx.Exec(ctx, `INSERT INTO schema_migrations (version) VALUES ($1)`, version)
		} else {
			_, err = tx.Exec(ctx, `DELETE FROM schema_migrations WHERE version = $1`, version)
		}
		if err != nil {
			_ = tx.Rollback(ctx)
			logger.Error("update schema_migrations failed", "version", version, "error", err)
			os.Exit(1)
		}
		if err := tx.Commit(ctx); err != nil {
			logger.Error("commit migration failed", "version", version, "error", err)
			os.Exit(1)
		}
		logger.Info("migration applied", "direction", direction, "version", version)
	}
}
