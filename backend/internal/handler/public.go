package handler

import (
	"context"
	"errors"
	"log/slog"
	"net/http"
	"strconv"
	"strings"
	"time"

	"github.com/go-chi/chi/v5"

	"stroymeb/backend/internal/model"
	"stroymeb/backend/internal/repository"
	"stroymeb/backend/internal/service"
)

type PublicHandler struct {
	store      repository.Store
	calculator *service.CalculatorService
	leads      *service.LeadService
	logger     *slog.Logger
}

func NewPublicHandler(
	store repository.Store,
	calculator *service.CalculatorService,
	leads *service.LeadService,
	logger *slog.Logger,
) *PublicHandler {
	return &PublicHandler{
		store:      store,
		calculator: calculator,
		leads:      leads,
		logger:     logger,
	}
}

func (h *PublicHandler) Health(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 3*time.Second)
	defer cancel()

	if err := h.store.Ping(ctx); err != nil {
		h.logger.Error("health check failed", "error", err)
		writeError(w, http.StatusServiceUnavailable, "database unavailable")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "ok"})
}

func (h *PublicHandler) GetSettings(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	lang := model.ParseLocale(r.URL.Query().Get("lang"))
	settings, err := h.store.GetSettings(ctx)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "settings not found")
			return
		}
		h.logger.Error("get settings failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load settings")
		return
	}

	writeJSON(w, http.StatusOK, settings.ToPublic(lang))
}

func (h *PublicHandler) ListCategories(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	lang := model.ParseLocale(r.URL.Query().Get("lang"))
	cats, err := h.store.ListCategories(ctx, true)
	if err != nil {
		h.logger.Error("list categories failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load categories")
		return
	}

	res := make([]model.PublicCategory, 0, len(cats))
	for _, c := range cats {
		res = append(res, c.ToPublic(lang))
	}
	writeJSON(w, http.StatusOK, res)
}

func (h *PublicHandler) GetCategoryBySlug(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	lang := model.ParseLocale(r.URL.Query().Get("lang"))
	slug := chi.URLParam(r, "slug")

	cat, err := h.store.GetCategoryBySlug(ctx, slug)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "category not found")
			return
		}
		h.logger.Error("get category failed", "slug", slug, "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load category")
		return
	}

	projects, _, err := h.store.ListProjects(ctx, model.ProjectFilter{
		CategorySlug:  slug,
		PublishedOnly: true,
		Page:          1,
		Limit:         24,
	})
	if err != nil {
		h.logger.Error("list category projects failed", "slug", slug, "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load category projects")
		return
	}

	pubProjects := make([]model.PublicProject, 0, len(projects))
	for _, p := range projects {
		pubProjects = append(pubProjects, p.ToPublic(lang))
	}

	writeJSON(w, http.StatusOK, model.CategoryWithProjects{
		Category: cat.ToPublic(lang),
		Projects: pubProjects,
	})
}

func (h *PublicHandler) ListProjects(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	q := r.URL.Query()
	lang := model.ParseLocale(q.Get("lang"))

	page, _ := strconv.Atoi(q.Get("page"))
	if page < 1 {
		page = 1
	}
	limit, _ := strconv.Atoi(q.Get("limit"))
	if limit <= 0 {
		limit = 9
	}
	if limit > 50 {
		limit = 50
	}

	featured := strings.EqualFold(q.Get("featured"), "true") || q.Get("featured") == "1"

	projects, total, err := h.store.ListProjects(ctx, model.ProjectFilter{
		CategorySlug:  strings.TrimSpace(q.Get("category")),
		FeaturedOnly:  featured,
		PublishedOnly: true,
		Page:          page,
		Limit:         limit,
	})
	if err != nil {
		h.logger.Error("list projects failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load projects")
		return
	}

	items := make([]model.PublicProject, 0, len(projects))
	for _, p := range projects {
		items = append(items, p.ToPublic(lang))
	}

	writeJSON(w, http.StatusOK, model.PaginatedProjects{
		Items: items,
		Total: total,
		Page:  page,
		Limit: limit,
	})
}

func (h *PublicHandler) GetProjectBySlug(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	lang := model.ParseLocale(r.URL.Query().Get("lang"))
	slug := chi.URLParam(r, "slug")

	project, err := h.store.GetProjectBySlug(ctx, slug, true)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "project not found")
			return
		}
		h.logger.Error("get project failed", "slug", slug, "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load project")
		return
	}

	writeJSON(w, http.StatusOK, project.ToPublic(lang))
}

func (h *PublicHandler) GetCalculatorConfig(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	lang := model.ParseLocale(r.URL.Query().Get("lang"))
	cfg, err := h.calculator.GetPublicConfig(ctx, lang)
	if err != nil {
		h.logger.Error("get calculator config failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load calculator config")
		return
	}
	writeJSON(w, http.StatusOK, cfg)
}

func (h *PublicHandler) EstimateCalculator(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var req model.CalculatorEstimateRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	resp, err := h.calculator.Estimate(ctx, req)
	if err != nil {
		if errors.Is(err, service.ErrInvalidInput) {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "calculator category not found")
			return
		}
		h.logger.Error("estimate failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to calculate estimate")
		return
	}

	writeJSON(w, http.StatusOK, resp)
}

func (h *PublicHandler) CreateLead(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var req model.CreateLeadRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	lead, err := h.leads.CreateLead(ctx, req)
	if err != nil {
		if errors.Is(err, service.ErrSpamDetected) {
			// Return 201 silently to avoid alerting bots.
			writeJSON(w, http.StatusCreated, map[string]string{"status": "accepted"})
			return
		}
		if errors.Is(err, service.ErrInvalidInput) {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		h.logger.Error("create lead failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to save lead")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]any{
		"id":     lead.ID,
		"status": lead.Status,
		"locale": lead.Locale,
	})
}

func (h *PublicHandler) ListReviews(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	lang := model.ParseLocale(r.URL.Query().Get("lang"))
	reviews, err := h.store.ListReviews(ctx, true)
	if err != nil {
		h.logger.Error("list reviews failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load reviews")
		return
	}

	out := make([]model.PublicReview, 0, len(reviews))
	for _, rv := range reviews {
		out = append(out, rv.ToPublic(lang))
	}
	writeJSON(w, http.StatusOK, out)
}

func (h *PublicHandler) ListFAQ(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	lang := model.ParseLocale(r.URL.Query().Get("lang"))
	items, err := h.store.ListFAQ(ctx, true)
	if err != nil {
		h.logger.Error("list faq failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load faq")
		return
	}

	out := make([]model.PublicFAQItem, 0, len(items))
	for _, f := range items {
		out = append(out, f.ToPublic(lang))
	}
	writeJSON(w, http.StatusOK, out)
}
