package postgres

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"stroymeb/backend/internal/model"
	"stroymeb/backend/internal/repository"
)

type Store struct {
	pool *pgxpool.Pool
}

func New(pool *pgxpool.Pool) *Store {
	return &Store{pool: pool}
}

func (s *Store) Ping(ctx context.Context) error {
	return s.pool.Ping(ctx)
}

func (s *Store) Close() {
	s.pool.Close()
}

func (s *Store) Pool() *pgxpool.Pool {
	return s.pool
}

// Users

func (s *Store) GetUserByEmail(ctx context.Context, email string) (*model.User, error) {
	const q = `SELECT id, email, password_hash, role, created_at FROM users WHERE LOWER(email) = LOWER($1)`
	var u model.User
	err := s.pool.QueryRow(ctx, q, email).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, repository.ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get user by email: %w", err)
	}
	return &u, nil
}

func (s *Store) GetUserByID(ctx context.Context, id int64) (*model.User, error) {
	const q = `SELECT id, email, password_hash, role, created_at FROM users WHERE id = $1`
	var u model.User
	err := s.pool.QueryRow(ctx, q, id).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.CreatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, repository.ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get user by id: %w", err)
	}
	return &u, nil
}

func (s *Store) UpsertAdminUser(ctx context.Context, email, passwordHash, role string) (*model.User, error) {
	const q = `
		INSERT INTO users (email, password_hash, role)
		VALUES ($1, $2, $3)
		ON CONFLICT (email) DO UPDATE
			SET password_hash = EXCLUDED.password_hash,
			    role = EXCLUDED.role
		RETURNING id, email, password_hash, role, created_at`
	var u model.User
	err := s.pool.QueryRow(ctx, q, email, passwordHash, role).Scan(&u.ID, &u.Email, &u.PasswordHash, &u.Role, &u.CreatedAt)
	if err != nil {
		return nil, fmt.Errorf("upsert admin user: %w", err)
	}
	return &u, nil
}

// Site Settings

func (s *Store) GetSettings(ctx context.Context) (*model.SiteSettings, error) {
	const q = `
		SELECT id, company_name, tagline_ru, tagline_kk, phone, whatsapp_phone,
		       instagram_url, twogis_url, google_maps_url, address_ru, address_kk,
		       working_hours_ru, working_hours_kk, legal_info_ru, legal_info_kk, updated_at
		FROM site_settings
		WHERE id = 1`
	var st model.SiteSettings
	err := s.pool.QueryRow(ctx, q).Scan(
		&st.ID, &st.CompanyName, &st.TaglineRU, &st.TaglineKK, &st.Phone, &st.WhatsAppPhone,
		&st.InstagramURL, &st.TwoGISURL, &st.GoogleMapsURL, &st.AddressRU, &st.AddressKK,
		&st.WorkingHoursRU, &st.WorkingHoursKK, &st.LegalInfoRU, &st.LegalInfoKK, &st.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, repository.ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get settings: %w", err)
	}
	return &st, nil
}

func (s *Store) UpdateSettings(ctx context.Context, st model.SiteSettings) (*model.SiteSettings, error) {
	const q = `
		INSERT INTO site_settings (
			id, company_name, tagline_ru, tagline_kk, phone, whatsapp_phone,
			instagram_url, twogis_url, google_maps_url, address_ru, address_kk,
			working_hours_ru, working_hours_kk, legal_info_ru, legal_info_kk, updated_at
		) VALUES (
			1, $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, NOW()
		)
		ON CONFLICT (id) DO UPDATE SET
			company_name = EXCLUDED.company_name,
			tagline_ru = EXCLUDED.tagline_ru,
			tagline_kk = EXCLUDED.tagline_kk,
			phone = EXCLUDED.phone,
			whatsapp_phone = EXCLUDED.whatsapp_phone,
			instagram_url = EXCLUDED.instagram_url,
			twogis_url = EXCLUDED.twogis_url,
			google_maps_url = EXCLUDED.google_maps_url,
			address_ru = EXCLUDED.address_ru,
			address_kk = EXCLUDED.address_kk,
			working_hours_ru = EXCLUDED.working_hours_ru,
			working_hours_kk = EXCLUDED.working_hours_kk,
			legal_info_ru = EXCLUDED.legal_info_ru,
			legal_info_kk = EXCLUDED.legal_info_kk,
			updated_at = NOW()
		RETURNING id, company_name, tagline_ru, tagline_kk, phone, whatsapp_phone,
		          instagram_url, twogis_url, google_maps_url, address_ru, address_kk,
		          working_hours_ru, working_hours_kk, legal_info_ru, legal_info_kk, updated_at`
	var out model.SiteSettings
	err := s.pool.QueryRow(ctx, q,
		st.CompanyName, st.TaglineRU, st.TaglineKK, st.Phone, st.WhatsAppPhone,
		st.InstagramURL, st.TwoGISURL, st.GoogleMapsURL, st.AddressRU, st.AddressKK,
		st.WorkingHoursRU, st.WorkingHoursKK, st.LegalInfoRU, st.LegalInfoKK,
	).Scan(
		&out.ID, &out.CompanyName, &out.TaglineRU, &out.TaglineKK, &out.Phone, &out.WhatsAppPhone,
		&out.InstagramURL, &out.TwoGISURL, &out.GoogleMapsURL, &out.AddressRU, &out.AddressKK,
		&out.WorkingHoursRU, &out.WorkingHoursKK, &out.LegalInfoRU, &out.LegalInfoKK, &out.UpdatedAt,
	)
	if err != nil {
		return nil, fmt.Errorf("update settings: %w", err)
	}
	return &out, nil
}

// Categories

func (s *Store) ListCategories(ctx context.Context, activeOnly bool) ([]model.Category, error) {
	q := `
		SELECT id, slug, title_ru, title_kk, short_description_ru, short_description_kk,
		       seo_title_ru, seo_title_kk, seo_description_ru, seo_description_kk,
		       price_from_kzt, cover_url, sort_order, is_active
		FROM categories`
	if activeOnly {
		q += ` WHERE is_active = TRUE`
	}
	q += ` ORDER BY sort_order ASC, id ASC`

	rows, err := s.pool.Query(ctx, q)
	if err != nil {
		return nil, fmt.Errorf("list categories: %w", err)
	}
	defer rows.Close()

	out := make([]model.Category, 0)
	for rows.Next() {
		var c model.Category
		if err := rows.Scan(
			&c.ID, &c.Slug, &c.TitleRU, &c.TitleKK, &c.ShortDescriptionRU, &c.ShortDescriptionKK,
			&c.SEOTitleRU, &c.SEOTitleKK, &c.SEODescriptionRU, &c.SEODescriptionKK,
			&c.PriceFromKZT, &c.CoverURL, &c.SortOrder, &c.IsActive,
		); err != nil {
			return nil, fmt.Errorf("scan category: %w", err)
		}
		out = append(out, c)
	}
	return out, rows.Err()
}

func (s *Store) GetCategoryBySlug(ctx context.Context, slug string) (*model.Category, error) {
	const q = `
		SELECT id, slug, title_ru, title_kk, short_description_ru, short_description_kk,
		       seo_title_ru, seo_title_kk, seo_description_ru, seo_description_kk,
		       price_from_kzt, cover_url, sort_order, is_active
		FROM categories
		WHERE slug = $1`
	var c model.Category
	err := s.pool.QueryRow(ctx, q, slug).Scan(
		&c.ID, &c.Slug, &c.TitleRU, &c.TitleKK, &c.ShortDescriptionRU, &c.ShortDescriptionKK,
		&c.SEOTitleRU, &c.SEOTitleKK, &c.SEODescriptionRU, &c.SEODescriptionKK,
		&c.PriceFromKZT, &c.CoverURL, &c.SortOrder, &c.IsActive,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, repository.ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get category by slug: %w", err)
	}
	return &c, nil
}

// Projects

func (s *Store) ListProjects(ctx context.Context, filter model.ProjectFilter) ([]model.Project, int, error) {
	where := make([]string, 0)
	args := make([]any, 0)
	argIdx := 1

	if filter.PublishedOnly {
		where = append(where, "p.is_published = TRUE")
	}
	if filter.FeaturedOnly {
		where = append(where, "p.is_featured = TRUE")
	}
	if strings.TrimSpace(filter.CategorySlug) != "" {
		where = append(where, fmt.Sprintf("c.slug = $%d", argIdx))
		args = append(args, strings.TrimSpace(filter.CategorySlug))
		argIdx++
	}

	whereClause := ""
	if len(where) > 0 {
		whereClause = " WHERE " + strings.Join(where, " AND ")
	}

	countQ := `SELECT COUNT(*) FROM projects p JOIN categories c ON c.id = p.category_id` + whereClause
	var total int
	if err := s.pool.QueryRow(ctx, countQ, args...).Scan(&total); err != nil {
		return nil, 0, fmt.Errorf("count projects: %w", err)
	}

	page := filter.Page
	if page < 1 {
		page = 1
	}
	limit := filter.Limit
	if limit <= 0 {
		limit = 12
	}
	if limit > 100 {
		limit = 100
	}
	offset := (page - 1) * limit

	listQ := fmt.Sprintf(`
		SELECT p.id, p.category_id, c.slug, c.title_ru, c.title_kk, p.slug,
		       p.title_ru, p.title_kk, p.location_almaty_ru, p.location_almaty_kk,
		       p.description_ru, p.description_kk, p.materials_summary_ru, p.materials_summary_kk,
		       p.hardware_summary_ru, p.hardware_summary_kk, p.dimensions, p.production_days,
		       p.price_kzt, p.is_featured, p.is_published, p.created_at
		FROM projects p
		JOIN categories c ON c.id = p.category_id
		%s
		ORDER BY p.is_featured DESC, p.created_at DESC, p.id DESC
		LIMIT $%d OFFSET $%d`, whereClause, argIdx, argIdx+1)

	argsWithPaging := append(args, limit, offset)
	rows, err := s.pool.Query(ctx, listQ, argsWithPaging...)
	if err != nil {
		return nil, 0, fmt.Errorf("list projects: %w", err)
	}
	defer rows.Close()

	projects := make([]model.Project, 0)
	projectIDs := make([]int64, 0)
	for rows.Next() {
		var p model.Project
		if err := rows.Scan(
			&p.ID, &p.CategoryID, &p.CategorySlug, &p.CategoryTitleRU, &p.CategoryTitleKK, &p.Slug,
			&p.TitleRU, &p.TitleKK, &p.LocationAlmatyRU, &p.LocationAlmatyKK,
			&p.DescriptionRU, &p.DescriptionKK, &p.MaterialsSummaryRU, &p.MaterialsSummaryKK,
			&p.HardwareSummaryRU, &p.HardwareSummaryKK, &p.Dimensions, &p.ProductionDays,
			&p.PriceKZT, &p.IsFeatured, &p.IsPublished, &p.CreatedAt,
		); err != nil {
			return nil, 0, fmt.Errorf("scan project: %w", err)
		}
		p.Images = make([]model.ProjectImage, 0)
		projects = append(projects, p)
		projectIDs = append(projectIDs, p.ID)
	}
	if err := rows.Err(); err != nil {
		return nil, 0, err
	}

	if len(projectIDs) > 0 {
		imgMap, err := s.loadProjectImages(ctx, projectIDs)
		if err != nil {
			return nil, 0, err
		}
		for i := range projects {
			if imgs, ok := imgMap[projects[i].ID]; ok {
				projects[i].Images = imgs
			}
		}
	}

	return projects, total, nil
}

func (s *Store) loadProjectImages(ctx context.Context, projectIDs []int64) (map[int64][]model.ProjectImage, error) {
	const q = `
		SELECT id, project_id, image_url, alt_ru, alt_kk, is_cover, sort_order
		FROM project_images
		WHERE project_id = ANY($1)
		ORDER BY is_cover DESC, sort_order ASC, id ASC`
	rows, err := s.pool.Query(ctx, q, projectIDs)
	if err != nil {
		return nil, fmt.Errorf("load project images: %w", err)
	}
	defer rows.Close()

	res := make(map[int64][]model.ProjectImage)
	for rows.Next() {
		var img model.ProjectImage
		if err := rows.Scan(&img.ID, &img.ProjectID, &img.ImageURL, &img.AltRU, &img.AltKK, &img.IsCover, &img.SortOrder); err != nil {
			return nil, fmt.Errorf("scan project image: %w", err)
		}
		res[img.ProjectID] = append(res[img.ProjectID], img)
	}
	return res, rows.Err()
}

func (s *Store) GetProjectBySlug(ctx context.Context, slug string, publishedOnly bool) (*model.Project, error) {
	q := `
		SELECT p.id, p.category_id, c.slug, c.title_ru, c.title_kk, p.slug,
		       p.title_ru, p.title_kk, p.location_almaty_ru, p.location_almaty_kk,
		       p.description_ru, p.description_kk, p.materials_summary_ru, p.materials_summary_kk,
		       p.hardware_summary_ru, p.hardware_summary_kk, p.dimensions, p.production_days,
		       p.price_kzt, p.is_featured, p.is_published, p.created_at
		FROM projects p
		JOIN categories c ON c.id = p.category_id
		WHERE p.slug = $1`
	if publishedOnly {
		q += ` AND p.is_published = TRUE`
	}

	var p model.Project
	err := s.pool.QueryRow(ctx, q, slug).Scan(
		&p.ID, &p.CategoryID, &p.CategorySlug, &p.CategoryTitleRU, &p.CategoryTitleKK, &p.Slug,
		&p.TitleRU, &p.TitleKK, &p.LocationAlmatyRU, &p.LocationAlmatyKK,
		&p.DescriptionRU, &p.DescriptionKK, &p.MaterialsSummaryRU, &p.MaterialsSummaryKK,
		&p.HardwareSummaryRU, &p.HardwareSummaryKK, &p.Dimensions, &p.ProductionDays,
		&p.PriceKZT, &p.IsFeatured, &p.IsPublished, &p.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, repository.ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get project by slug: %w", err)
	}
	imgMap, err := s.loadProjectImages(ctx, []int64{p.ID})
	if err != nil {
		return nil, err
	}
	p.Images = imgMap[p.ID]
	if p.Images == nil {
		p.Images = make([]model.ProjectImage, 0)
	}
	return &p, nil
}

func (s *Store) GetProjectByID(ctx context.Context, id int64) (*model.Project, error) {
	const q = `
		SELECT p.id, p.category_id, c.slug, c.title_ru, c.title_kk, p.slug,
		       p.title_ru, p.title_kk, p.location_almaty_ru, p.location_almaty_kk,
		       p.description_ru, p.description_kk, p.materials_summary_ru, p.materials_summary_kk,
		       p.hardware_summary_ru, p.hardware_summary_kk, p.dimensions, p.production_days,
		       p.price_kzt, p.is_featured, p.is_published, p.created_at
		FROM projects p
		JOIN categories c ON c.id = p.category_id
		WHERE p.id = $1`
	var p model.Project
	err := s.pool.QueryRow(ctx, q, id).Scan(
		&p.ID, &p.CategoryID, &p.CategorySlug, &p.CategoryTitleRU, &p.CategoryTitleKK, &p.Slug,
		&p.TitleRU, &p.TitleKK, &p.LocationAlmatyRU, &p.LocationAlmatyKK,
		&p.DescriptionRU, &p.DescriptionKK, &p.MaterialsSummaryRU, &p.MaterialsSummaryKK,
		&p.HardwareSummaryRU, &p.HardwareSummaryKK, &p.Dimensions, &p.ProductionDays,
		&p.PriceKZT, &p.IsFeatured, &p.IsPublished, &p.CreatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, repository.ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get project by id: %w", err)
	}
	imgMap, err := s.loadProjectImages(ctx, []int64{p.ID})
	if err != nil {
		return nil, err
	}
	p.Images = imgMap[p.ID]
	if p.Images == nil {
		p.Images = make([]model.ProjectImage, 0)
	}
	return &p, nil
}

func (s *Store) CreateProject(ctx context.Context, p model.Project) (*model.Project, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin tx: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	const insertProjectQ = `
		INSERT INTO projects (
			category_id, slug, title_ru, title_kk, location_almaty_ru, location_almaty_kk,
			description_ru, description_kk, materials_summary_ru, materials_summary_kk,
			hardware_summary_ru, hardware_summary_kk, dimensions, production_days,
			price_kzt, is_featured, is_published
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17)
		RETURNING id, created_at`

	err = tx.QueryRow(ctx, insertProjectQ,
		p.CategoryID, p.Slug, p.TitleRU, p.TitleKK, p.LocationAlmatyRU, p.LocationAlmatyKK,
		p.DescriptionRU, p.DescriptionKK, p.MaterialsSummaryRU, p.MaterialsSummaryKK,
		p.HardwareSummaryRU, p.HardwareSummaryKK, p.Dimensions, p.ProductionDays,
		p.PriceKZT, p.IsFeatured, p.IsPublished,
	).Scan(&p.ID, &p.CreatedAt)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return nil, repository.ErrConflict
		}
		return nil, fmt.Errorf("insert project: %w", err)
	}

	const insertImgQ = `
		INSERT INTO project_images (project_id, image_url, alt_ru, alt_kk, is_cover, sort_order)
		VALUES ($1, $2, $3, $4, $5, $6)`
	for i, img := range p.Images {
		if _, err := tx.Exec(ctx, insertImgQ, p.ID, img.ImageURL, img.AltRU, img.AltKK, img.IsCover, i+1); err != nil {
			return nil, fmt.Errorf("insert project image: %w", err)
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit project: %w", err)
	}

	return s.GetProjectByID(ctx, p.ID)
}

func (s *Store) UpdateProject(ctx context.Context, p model.Project) (*model.Project, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return nil, fmt.Errorf("begin tx: %w", err)
	}
	defer func() { _ = tx.Rollback(ctx) }()

	const updateProjectQ = `
		UPDATE projects SET
			category_id = $2,
			slug = $3,
			title_ru = $4,
			title_kk = $5,
			location_almaty_ru = $6,
			location_almaty_kk = $7,
			description_ru = $8,
			description_kk = $9,
			materials_summary_ru = $10,
			materials_summary_kk = $11,
			hardware_summary_ru = $12,
			hardware_summary_kk = $13,
			dimensions = $14,
			production_days = $15,
			price_kzt = $16,
			is_featured = $17,
			is_published = $18
		WHERE id = $1`

	ct, err := tx.Exec(ctx, updateProjectQ,
		p.ID, p.CategoryID, p.Slug, p.TitleRU, p.TitleKK, p.LocationAlmatyRU, p.LocationAlmatyKK,
		p.DescriptionRU, p.DescriptionKK, p.MaterialsSummaryRU, p.MaterialsSummaryKK,
		p.HardwareSummaryRU, p.HardwareSummaryKK, p.Dimensions, p.ProductionDays,
		p.PriceKZT, p.IsFeatured, p.IsPublished,
	)
	if err != nil {
		var pgErr *pgconn.PgError
		if errors.As(err, &pgErr) && pgErr.Code == "23505" {
			return nil, repository.ErrConflict
		}
		return nil, fmt.Errorf("update project: %w", err)
	}
	if ct.RowsAffected() == 0 {
		return nil, repository.ErrNotFound
	}

	if _, err := tx.Exec(ctx, `DELETE FROM project_images WHERE project_id = $1`, p.ID); err != nil {
		return nil, fmt.Errorf("clear project images: %w", err)
	}

	const insertImgQ = `
		INSERT INTO project_images (project_id, image_url, alt_ru, alt_kk, is_cover, sort_order)
		VALUES ($1, $2, $3, $4, $5, $6)`
	for i, img := range p.Images {
		if _, err := tx.Exec(ctx, insertImgQ, p.ID, img.ImageURL, img.AltRU, img.AltKK, img.IsCover, i+1); err != nil {
			return nil, fmt.Errorf("insert project image: %w", err)
		}
	}

	if err := tx.Commit(ctx); err != nil {
		return nil, fmt.Errorf("commit update project: %w", err)
	}

	return s.GetProjectByID(ctx, p.ID)
}

func (s *Store) DeleteProject(ctx context.Context, id int64) error {
	ct, err := s.pool.Exec(ctx, `DELETE FROM projects WHERE id = $1`, id)
	if err != nil {
		return fmt.Errorf("delete project: %w", err)
	}
	if ct.RowsAffected() == 0 {
		return repository.ErrNotFound
	}
	return nil
}

// Calculator Rates

func (s *Store) ListCalculatorRates(ctx context.Context) ([]model.CalculatorRate, error) {
	const q = `
		SELECT id, category_slug, base_rate_per_meter_kzt, facade_multipliers, hardware_multipliers, updated_at
		FROM calculator_rates
		ORDER BY id ASC`
	rows, err := s.pool.Query(ctx, q)
	if err != nil {
		return nil, fmt.Errorf("list calculator rates: %w", err)
	}
	defer rows.Close()

	out := make([]model.CalculatorRate, 0)
	for rows.Next() {
		var r model.CalculatorRate
		var facadeJSON, hwJSON []byte
		if err := rows.Scan(&r.ID, &r.CategorySlug, &r.BaseRatePerMeterKZT, &facadeJSON, &hwJSON, &r.UpdatedAt); err != nil {
			return nil, fmt.Errorf("scan calculator rate: %w", err)
		}
		if err := json.Unmarshal(facadeJSON, &r.FacadeMultipliers); err != nil {
			return nil, fmt.Errorf("unmarshal facade multipliers: %w", err)
		}
		if err := json.Unmarshal(hwJSON, &r.HardwareMultipliers); err != nil {
			return nil, fmt.Errorf("unmarshal hardware multipliers: %w", err)
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func (s *Store) GetCalculatorRateByCategory(ctx context.Context, categorySlug string) (*model.CalculatorRate, error) {
	const q = `
		SELECT id, category_slug, base_rate_per_meter_kzt, facade_multipliers, hardware_multipliers, updated_at
		FROM calculator_rates
		WHERE category_slug = $1`
	var r model.CalculatorRate
	var facadeJSON, hwJSON []byte
	err := s.pool.QueryRow(ctx, q, categorySlug).Scan(&r.ID, &r.CategorySlug, &r.BaseRatePerMeterKZT, &facadeJSON, &hwJSON, &r.UpdatedAt)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, repository.ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get calculator rate: %w", err)
	}
	if err := json.Unmarshal(facadeJSON, &r.FacadeMultipliers); err != nil {
		return nil, fmt.Errorf("unmarshal facade multipliers: %w", err)
	}
	if err := json.Unmarshal(hwJSON, &r.HardwareMultipliers); err != nil {
		return nil, fmt.Errorf("unmarshal hardware multipliers: %w", err)
	}
	return &r, nil
}

func (s *Store) UpdateCalculatorRate(ctx context.Context, rate model.CalculatorRate) (*model.CalculatorRate, error) {
	facadeJSON, err := json.Marshal(rate.FacadeMultipliers)
	if err != nil {
		return nil, fmt.Errorf("marshal facade multipliers: %w", err)
	}
	hwJSON, err := json.Marshal(rate.HardwareMultipliers)
	if err != nil {
		return nil, fmt.Errorf("marshal hardware multipliers: %w", err)
	}

	const q = `
		UPDATE calculator_rates SET
			base_rate_per_meter_kzt = $2,
			facade_multipliers = $3,
			hardware_multipliers = $4,
			updated_at = NOW()
		WHERE id = $1
		RETURNING id, category_slug, base_rate_per_meter_kzt, facade_multipliers, hardware_multipliers, updated_at`

	var out model.CalculatorRate
	var outFacade, outHW []byte
	err = s.pool.QueryRow(ctx, q, rate.ID, rate.BaseRatePerMeterKZT, facadeJSON, hwJSON).Scan(
		&out.ID, &out.CategorySlug, &out.BaseRatePerMeterKZT, &outFacade, &outHW, &out.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, repository.ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("update calculator rate: %w", err)
	}
	_ = json.Unmarshal(outFacade, &out.FacadeMultipliers)
	_ = json.Unmarshal(outHW, &out.HardwareMultipliers)
	return &out, nil
}

// Leads

func (s *Store) CreateLead(ctx context.Context, l model.Lead) (*model.Lead, error) {
	var calcParam any
	if len(l.CalculatorPayload) > 0 && string(l.CalculatorPayload) != "null" {
		calcParam = []byte(l.CalculatorPayload)
	}

	const q = `
		INSERT INTO leads (
			name, phone, locale, district_almaty, source, project_id,
			calculator_payload, estimated_min_kzt, estimated_max_kzt,
			comment, status, manager_notes
		) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12)
		RETURNING id, created_at, updated_at`

	err := s.pool.QueryRow(ctx, q,
		l.Name, l.Phone, string(l.Locale), l.DistrictAlmaty, l.Source, l.ProjectID,
		calcParam, l.EstimatedMinKZT, l.EstimatedMaxKZT, l.Comment, l.Status, l.ManagerNotes,
	).Scan(&l.ID, &l.CreatedAt, &l.UpdatedAt)
	if err != nil {
		return nil, fmt.Errorf("create lead: %w", err)
	}
	return &l, nil
}

func (s *Store) ListLeads(ctx context.Context, status string) ([]model.Lead, error) {
	q := `
		SELECT id, name, phone, locale, district_almaty, source, project_id,
		       calculator_payload, estimated_min_kzt, estimated_max_kzt,
		       comment, status, manager_notes, created_at, updated_at
		FROM leads`
	args := make([]any, 0)
	if strings.TrimSpace(status) != "" {
		q += ` WHERE status = $1`
		args = append(args, strings.TrimSpace(status))
	}
	q += ` ORDER BY created_at DESC, id DESC`

	rows, err := s.pool.Query(ctx, q, args...)
	if err != nil {
		return nil, fmt.Errorf("list leads: %w", err)
	}
	defer rows.Close()

	out := make([]model.Lead, 0)
	for rows.Next() {
		var l model.Lead
		var localeStr string
		var calcBytes []byte
		if err := rows.Scan(
			&l.ID, &l.Name, &l.Phone, &localeStr, &l.DistrictAlmaty, &l.Source, &l.ProjectID,
			&calcBytes, &l.EstimatedMinKZT, &l.EstimatedMaxKZT,
			&l.Comment, &l.Status, &l.ManagerNotes, &l.CreatedAt, &l.UpdatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan lead: %w", err)
		}
		l.Locale = model.ParseLocale(localeStr)
		if len(calcBytes) > 0 {
			l.CalculatorPayload = json.RawMessage(calcBytes)
		}
		out = append(out, l)
	}
	return out, rows.Err()
}

func (s *Store) GetLeadByID(ctx context.Context, id int64) (*model.Lead, error) {
	const q = `
		SELECT id, name, phone, locale, district_almaty, source, project_id,
		       calculator_payload, estimated_min_kzt, estimated_max_kzt,
		       comment, status, manager_notes, created_at, updated_at
		FROM leads
		WHERE id = $1`
	var l model.Lead
	var localeStr string
	var calcBytes []byte
	err := s.pool.QueryRow(ctx, q, id).Scan(
		&l.ID, &l.Name, &l.Phone, &localeStr, &l.DistrictAlmaty, &l.Source, &l.ProjectID,
		&calcBytes, &l.EstimatedMinKZT, &l.EstimatedMaxKZT,
		&l.Comment, &l.Status, &l.ManagerNotes, &l.CreatedAt, &l.UpdatedAt,
	)
	if errors.Is(err, pgx.ErrNoRows) {
		return nil, repository.ErrNotFound
	}
	if err != nil {
		return nil, fmt.Errorf("get lead by id: %w", err)
	}
	l.Locale = model.ParseLocale(localeStr)
	if len(calcBytes) > 0 {
		l.CalculatorPayload = json.RawMessage(calcBytes)
	}
	return &l, nil
}

func (s *Store) UpdateLead(ctx context.Context, id int64, status *string, managerNotes *string) (*model.Lead, error) {
	existing, err := s.GetLeadByID(ctx, id)
	if err != nil {
		return nil, err
	}
	if status != nil {
		existing.Status = *status
	}
	if managerNotes != nil {
		existing.ManagerNotes = *managerNotes
	}
	existing.UpdatedAt = time.Now().UTC()

	const q = `
		UPDATE leads SET status = $2, manager_notes = $3, updated_at = NOW()
		WHERE id = $1
		RETURNING updated_at`
	if err := s.pool.QueryRow(ctx, q, id, existing.Status, existing.ManagerNotes).Scan(&existing.UpdatedAt); err != nil {
		return nil, fmt.Errorf("update lead: %w", err)
	}
	return existing, nil
}

// Reviews & FAQ

func (s *Store) ListReviews(ctx context.Context, publishedOnly bool) ([]model.Review, error) {
	q := `
		SELECT id, author_name, district_or_item_ru, district_or_item_kk,
		       rating, text_ru, text_kk, source_url, is_published, created_at
		FROM reviews`
	if publishedOnly {
		q += ` WHERE is_published = TRUE`
	}
	q += ` ORDER BY created_at DESC, id DESC`

	rows, err := s.pool.Query(ctx, q)
	if err != nil {
		return nil, fmt.Errorf("list reviews: %w", err)
	}
	defer rows.Close()

	out := make([]model.Review, 0)
	for rows.Next() {
		var r model.Review
		if err := rows.Scan(
			&r.ID, &r.AuthorName, &r.DistrictOrItemRU, &r.DistrictOrItemKK,
			&r.Rating, &r.TextRU, &r.TextKK, &r.SourceURL, &r.IsPublished, &r.CreatedAt,
		); err != nil {
			return nil, fmt.Errorf("scan review: %w", err)
		}
		out = append(out, r)
	}
	return out, rows.Err()
}

func (s *Store) ListFAQ(ctx context.Context, publishedOnly bool) ([]model.FAQItem, error) {
	q := `
		SELECT id, question_ru, question_kk, answer_ru, answer_kk, sort_order, is_published
		FROM faq_items`
	if publishedOnly {
		q += ` WHERE is_published = TRUE`
	}
	q += ` ORDER BY sort_order ASC, id ASC`

	rows, err := s.pool.Query(ctx, q)
	if err != nil {
		return nil, fmt.Errorf("list faq: %w", err)
	}
	defer rows.Close()

	out := make([]model.FAQItem, 0)
	for rows.Next() {
		var f model.FAQItem
		if err := rows.Scan(&f.ID, &f.QuestionRU, &f.QuestionKK, &f.AnswerRU, &f.AnswerKK, &f.SortOrder, &f.IsPublished); err != nil {
			return nil, fmt.Errorf("scan faq: %w", err)
		}
		out = append(out, f)
	}
	return out, rows.Err()
}
