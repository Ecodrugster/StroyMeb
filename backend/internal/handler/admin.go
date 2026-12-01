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
	"stroymeb/backend/internal/storage"
)

type AdminHandler struct {
	store    repository.Store
	leads    *service.LeadService
	uploader storage.Uploader
	logger   *slog.Logger
}

func NewAdminHandler(
	store repository.Store,
	leads *service.LeadService,
	uploader storage.Uploader,
	logger *slog.Logger,
) *AdminHandler {
	return &AdminHandler{
		store:    store,
		leads:    leads,
		uploader: uploader,
		logger:   logger,
	}
}

// Site Settings

func (h *AdminHandler) GetSettings(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	st, err := h.store.GetSettings(ctx)
	if err != nil {
		h.logger.Error("admin get settings failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load settings")
		return
	}
	writeJSON(w, http.StatusOK, st)
}

func (h *AdminHandler) UpdateSettings(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var req model.SiteSettings
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if strings.TrimSpace(req.CompanyName) == "" {
		writeError(w, http.StatusBadRequest, "company_name is required")
		return
	}

	updated, err := h.store.UpdateSettings(ctx, req)
	if err != nil {
		h.logger.Error("admin update settings failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to update settings")
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

// Categories (for admin dropdowns)

func (h *AdminHandler) ListCategories(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	cats, err := h.store.ListCategories(ctx, false)
	if err != nil {
		h.logger.Error("admin list categories failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load categories")
		return
	}
	writeJSON(w, http.StatusOK, cats)
}

// Leads

func (h *AdminHandler) ListLeads(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	status := strings.TrimSpace(r.URL.Query().Get("status"))
	leads, err := h.leads.ListLeads(ctx, status)
	if err != nil {
		if errors.Is(err, service.ErrInvalidInput) {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		h.logger.Error("admin list leads failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load leads")
		return
	}
	writeJSON(w, http.StatusOK, leads)
}

func (h *AdminHandler) UpdateLead(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id <= 0 {
		writeError(w, http.StatusBadRequest, "invalid lead id")
		return
	}

	var req model.UpdateLeadRequest
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}

	updated, err := h.leads.UpdateLead(ctx, id, req)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "lead not found")
			return
		}
		if errors.Is(err, service.ErrInvalidInput) {
			writeError(w, http.StatusBadRequest, err.Error())
			return
		}
		h.logger.Error("admin update lead failed", "id", id, "error", err)
		writeError(w, http.StatusInternalServerError, "failed to update lead")
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

// Projects CRUD

func (h *AdminHandler) ListProjects(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	projects, total, err := h.store.ListProjects(ctx, model.ProjectFilter{
		PublishedOnly: false,
		Page:          1,
		Limit:         100,
	})
	if err != nil {
		h.logger.Error("admin list projects failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load projects")
		return
	}
	writeJSON(w, http.StatusOK, map[string]any{
		"items": projects,
		"total": total,
	})
}

func (h *AdminHandler) CreateProject(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	var req model.Project
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	if err := validateProject(req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	created, err := h.store.CreateProject(ctx, req)
	if err != nil {
		if errors.Is(err, repository.ErrConflict) {
			writeError(w, http.StatusConflict, "project with this slug already exists")
			return
		}
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusBadRequest, "category not found")
			return
		}
		h.logger.Error("admin create project failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to create project")
		return
	}
	writeJSON(w, http.StatusCreated, created)
}

func (h *AdminHandler) UpdateProject(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id <= 0 {
		writeError(w, http.StatusBadRequest, "invalid project id")
		return
	}

	var req model.Project
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	req.ID = id
	if err := validateProject(req); err != nil {
		writeError(w, http.StatusBadRequest, err.Error())
		return
	}

	updated, err := h.store.UpdateProject(ctx, req)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "project not found")
			return
		}
		if errors.Is(err, repository.ErrConflict) {
			writeError(w, http.StatusConflict, "project with this slug already exists")
			return
		}
		h.logger.Error("admin update project failed", "id", id, "error", err)
		writeError(w, http.StatusInternalServerError, "failed to update project")
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

func (h *AdminHandler) DeleteProject(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id <= 0 {
		writeError(w, http.StatusBadRequest, "invalid project id")
		return
	}

	if err := h.store.DeleteProject(ctx, id); err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "project not found")
			return
		}
		h.logger.Error("admin delete project failed", "id", id, "error", err)
		writeError(w, http.StatusInternalServerError, "failed to delete project")
		return
	}
	writeJSON(w, http.StatusOK, map[string]string{"status": "deleted"})
}

func validateProject(p model.Project) error {
	if p.CategoryID <= 0 {
		return errors.New("category_id is required")
	}
	if strings.TrimSpace(p.Slug) == "" {
		return errors.New("slug is required")
	}
	if strings.TrimSpace(p.TitleRU) == "" {
		return errors.New("title_ru is required")
	}
	if p.ProductionDays <= 0 {
		return errors.New("production_days must be positive")
	}
	return nil
}

// Calculator Rates

func (h *AdminHandler) ListCalculatorRates(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	rates, err := h.store.ListCalculatorRates(ctx)
	if err != nil {
		h.logger.Error("admin list calculator rates failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to load calculator rates")
		return
	}
	writeJSON(w, http.StatusOK, rates)
}

func (h *AdminHandler) UpdateCalculatorRate(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 5*time.Second)
	defer cancel()

	id, err := strconv.ParseInt(chi.URLParam(r, "id"), 10, 64)
	if err != nil || id <= 0 {
		writeError(w, http.StatusBadRequest, "invalid rate id")
		return
	}

	var req model.CalculatorRate
	if err := decodeJSON(r, &req); err != nil {
		writeError(w, http.StatusBadRequest, "invalid request body")
		return
	}
	req.ID = id
	if req.BaseRatePerMeterKZT <= 0 {
		writeError(w, http.StatusBadRequest, "base_rate_per_meter_kzt must be positive")
		return
	}
	if len(req.FacadeMultipliers) == 0 || len(req.HardwareMultipliers) == 0 {
		writeError(w, http.StatusBadRequest, "facade_multipliers and hardware_multipliers are required")
		return
	}

	updated, err := h.store.UpdateCalculatorRate(ctx, req)
	if err != nil {
		if errors.Is(err, repository.ErrNotFound) {
			writeError(w, http.StatusNotFound, "calculator rate not found")
			return
		}
		h.logger.Error("admin update calculator rate failed", "id", id, "error", err)
		writeError(w, http.StatusInternalServerError, "failed to update calculator rate")
		return
	}
	writeJSON(w, http.StatusOK, updated)
}

// Image Upload

func (h *AdminHandler) UploadImage(w http.ResponseWriter, r *http.Request) {
	ctx, cancel := context.WithTimeout(r.Context(), 15*time.Second)
	defer cancel()

	r.Body = http.MaxBytesReader(w, r.Body, storage.MaxUploadSizeBytes+1024*1024)
	if err := r.ParseMultipartForm(storage.MaxUploadSizeBytes); err != nil {
		writeError(w, http.StatusBadRequest, "invalid multipart form or file too large (max 5 MB)")
		return
	}

	file, _, err := r.FormFile("file")
	if err != nil {
		writeError(w, http.StatusBadRequest, "file field is required")
		return
	}
	defer file.Close()

	data, err := storage.ReadLimited(file, storage.MaxUploadSizeBytes)
	if err != nil {
		if errors.Is(err, storage.ErrFileTooLarge) {
			writeError(w, http.StatusRequestEntityTooLarge, err.Error())
			return
		}
		writeError(w, http.StatusBadRequest, "failed to read file")
		return
	}

	url, err := h.uploader.UploadImage(ctx, data)
	if err != nil {
		if errors.Is(err, storage.ErrUnsupportedMediaType) {
			writeError(w, http.StatusUnsupportedMediaType, err.Error())
			return
		}
		if errors.Is(err, storage.ErrFileTooLarge) {
			writeError(w, http.StatusRequestEntityTooLarge, err.Error())
			return
		}
		h.logger.Error("upload image failed", "error", err)
		writeError(w, http.StatusInternalServerError, "failed to upload image")
		return
	}

	writeJSON(w, http.StatusCreated, map[string]string{
		"url": url,
	})
}
