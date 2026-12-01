package main

import (
	"context"
	"encoding/json"
	"log/slog"
	"os"
	"time"

	"golang.org/x/crypto/bcrypt"

	"stroymeb/backend/internal/config"
	"stroymeb/backend/internal/database"
	"stroymeb/backend/internal/repository/postgres"
	"stroymeb/backend/internal/seeddata"
)

func main() {
	logger := slog.New(slog.NewTextHandler(os.Stdout, nil))
	cfg := config.Load()

	ctx, cancel := context.WithTimeout(context.Background(), 30*time.Second)
	defer cancel()

	pool, err := database.NewPool(ctx, cfg.DatabaseURL)
	if err != nil {
		logger.Error("failed to connect to database", "error", err)
		os.Exit(1)
	}
	defer pool.Close()

	store := postgres.New(pool)

	// 1. Admin user from .env
	hash, err := bcrypt.GenerateFromPassword([]byte(cfg.AdminPassword), bcrypt.DefaultCost)
	if err != nil {
		logger.Error("failed to hash admin password", "error", err)
		os.Exit(1)
	}
	if _, err := store.UpsertAdminUser(ctx, cfg.AdminEmail, string(hash), "admin"); err != nil {
		logger.Error("failed to seed admin user", "error", err)
		os.Exit(1)
	}
	logger.Info("seeded admin user", "email", cfg.AdminEmail)

	// 2. Site settings (insert if missing)
	if _, err := store.GetSettings(ctx); err != nil {
		if _, err := store.UpdateSettings(ctx, seeddata.DefaultSettings()); err != nil {
			logger.Error("failed to seed site_settings", "error", err)
			os.Exit(1)
		}
		logger.Info("seeded site_settings with placeholders")
	}

	// 3. Categories
	catIDBySlug := make(map[string]int64)
	for _, c := range seeddata.DefaultCategories() {
		var id int64
		err := pool.QueryRow(ctx, `
			INSERT INTO categories (
				slug, title_ru, title_kk, short_description_ru, short_description_kk,
				seo_title_ru, seo_title_kk, seo_description_ru, seo_description_kk,
				price_from_kzt, cover_url, sort_order, is_active
			) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13)
			ON CONFLICT (slug) DO UPDATE SET
				title_ru = EXCLUDED.title_ru,
				title_kk = EXCLUDED.title_kk
			RETURNING id`,
			c.Slug, c.TitleRU, c.TitleKK, c.ShortDescriptionRU, c.ShortDescriptionKK,
			c.SEOTitleRU, c.SEOTitleKK, c.SEODescriptionRU, c.SEODescriptionKK,
			c.PriceFromKZT, c.CoverURL, c.SortOrder, c.IsActive,
		).Scan(&id)
		if err != nil {
			logger.Error("failed to seed category", "slug", c.Slug, "error", err)
			os.Exit(1)
		}
		catIDBySlug[c.Slug] = id
	}
	logger.Info("seeded categories", "count", len(catIDBySlug))

	// 4. Projects & Images
	for _, p := range seeddata.DefaultProjects() {
		if _, err := store.GetProjectBySlug(ctx, p.Slug, false); err == nil {
			continue
		}
		p.CategoryID = catIDBySlug[p.CategorySlug]
		if _, err := store.CreateProject(ctx, p); err != nil {
			logger.Error("failed to seed project", "slug", p.Slug, "error", err)
			os.Exit(1)
		}
	}
	logger.Info("seeded portfolio projects")

	// 5. Calculator Rates
	for _, r := range seeddata.DefaultCalculatorRates() {
		fJSON, _ := json.Marshal(r.FacadeMultipliers)
		hJSON, _ := json.Marshal(r.HardwareMultipliers)
		_, err := pool.Exec(ctx, `
			INSERT INTO calculator_rates (category_slug, base_rate_per_meter_kzt, facade_multipliers, hardware_multipliers)
			VALUES ($1, $2, $3, $4)
			ON CONFLICT (category_slug) DO NOTHING`,
			r.CategorySlug, r.BaseRatePerMeterKZT, fJSON, hJSON,
		)
		if err != nil {
			logger.Error("failed to seed calculator rate", "slug", r.CategorySlug, "error", err)
			os.Exit(1)
		}
	}
	logger.Info("seeded calculator rates")

	// 6. Reviews (only if empty)
	var reviewCount int
	if err := pool.QueryRow(ctx, `SELECT COUNT(*) FROM reviews`).Scan(&reviewCount); err == nil && reviewCount == 0 {
		for _, rv := range seeddata.DefaultReviews() {
			_, err := pool.Exec(ctx, `
				INSERT INTO reviews (author_name, district_or_item_ru, district_or_item_kk, rating, text_ru, text_kk, source_url, is_published)
				VALUES ($1,$2,$3,$4,$5,$6,$7,$8)`,
				rv.AuthorName, rv.DistrictOrItemRU, rv.DistrictOrItemKK, rv.Rating, rv.TextRU, rv.TextKK, rv.SourceURL, rv.IsPublished,
			)
			if err != nil {
				logger.Error("failed to seed review", "error", err)
				os.Exit(1)
			}
		}
		logger.Info("seeded reviews")
	}

	// 7. FAQ (only if empty)
	var faqCount int
	if err := pool.QueryRow(ctx, `SELECT COUNT(*) FROM faq_items`).Scan(&faqCount); err == nil && faqCount == 0 {
		for _, f := range seeddata.DefaultFAQ() {
			_, err := pool.Exec(ctx, `
				INSERT INTO faq_items (question_ru, question_kk, answer_ru, answer_kk, sort_order, is_published)
				VALUES ($1,$2,$3,$4,$5,$6)`,
				f.QuestionRU, f.QuestionKK, f.AnswerRU, f.AnswerKK, f.SortOrder, f.IsPublished,
			)
			if err != nil {
				logger.Error("failed to seed faq", "error", err)
				os.Exit(1)
			}
		}
		logger.Info("seeded faq items")
	}

	logger.Info("database seeding completed successfully")
}
