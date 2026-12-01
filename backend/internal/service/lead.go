package service

import (
	"context"
	"errors"
	"fmt"
	"log/slog"
	"regexp"
	"strings"
	"time"

	"stroymeb/backend/internal/model"
	"stroymeb/backend/internal/notifier"
	"stroymeb/backend/internal/repository"
)

var (
	ErrSpamDetected = errors.New("spam detected")

	validSources = map[string]bool{
		"hero":       true,
		"calculator": true,
		"portfolio":  true,
		"contacts":   true,
		"modal":      true,
	}

	validLeadStatuses = map[string]bool{
		"new":        true,
		"contacted":  true,
		"measured":   true,
		"contract":   true,
		"production": true,
		"done":       true,
		"canceled":   true,
	}

	nonDigitRe = regexp.MustCompile(`\D`)
)

type LeadService struct {
	store    repository.Store
	notifier notifier.Notifier
	logger   *slog.Logger
}

func NewLeadService(store repository.Store, n notifier.Notifier, logger *slog.Logger) *LeadService {
	return &LeadService{
		store:    store,
		notifier: n,
		logger:   logger,
	}
}

// NormalizeKZPhone validates and normalizes Kazakhstani phone numbers (+7XXXXXXXXXX).
func NormalizeKZPhone(raw string) (string, error) {
	trimmed := strings.TrimSpace(raw)
	if trimmed == "" {
		return "", fmt.Errorf("%w: phone is required", ErrInvalidInput)
	}
	digits := nonDigitRe.ReplaceAllString(trimmed, "")
	if len(digits) == 11 && (digits[0] == '7' || digits[0] == '8') {
		return "+7" + digits[1:], nil
	}
	if len(digits) == 10 && digits[0] == '7' {
		return "+7" + digits, nil
	}
	return "", fmt.Errorf("%w: phone must be a valid Kazakhstan +7 number", ErrInvalidInput)
}

func (s *LeadService) CreateLead(ctx context.Context, req model.CreateLeadRequest) (*model.Lead, error) {
	// Honeypot check: bots fill the hidden "website" field.
	if strings.TrimSpace(req.Website) != "" {
		return nil, ErrSpamDetected
	}

	name := strings.TrimSpace(req.Name)
	if len([]rune(name)) < 2 || len([]rune(name)) > 120 {
		return nil, fmt.Errorf("%w: name must be between 2 and 120 characters", ErrInvalidInput)
	}

	phone, err := NormalizeKZPhone(req.Phone)
	if err != nil {
		return nil, err
	}

	source := strings.ToLower(strings.TrimSpace(req.Source))
	if source == "" {
		source = "modal"
	}
	if !validSources[source] {
		return nil, fmt.Errorf("%w: invalid source %q", ErrInvalidInput, req.Source)
	}

	locale := model.ParseLocale(req.Locale)
	comment := strings.TrimSpace(req.Comment)
	if len([]rune(comment)) > 2000 {
		return nil, fmt.Errorf("%w: comment is too long", ErrInvalidInput)
	}

	lead := model.Lead{
		Name:              name,
		Phone:             phone,
		Locale:            locale,
		DistrictAlmaty:    strings.TrimSpace(req.DistrictAlmaty),
		Source:            source,
		ProjectID:         req.ProjectID,
		CalculatorPayload: req.CalculatorPayload,
		EstimatedMinKZT:   req.EstimatedMinKZT,
		EstimatedMaxKZT:   req.EstimatedMaxKZT,
		Comment:           comment,
		Status:            "new",
	}

	created, err := s.store.CreateLead(ctx, lead)
	if err != nil {
		return nil, err
	}

	// Send Telegram notification asynchronously with its own timeout context.
	if s.notifier != nil {
		leadCopy := *created
		go func() {
			nCtx, cancel := context.WithTimeout(context.Background(), 10*time.Second)
			defer cancel()
			if err := s.notifier.NotifyNewLead(nCtx, leadCopy); err != nil {
				s.logger.Error("failed to send lead notification", "lead_id", leadCopy.ID, "error", err)
			}
		}()
	}

	return created, nil
}

func (s *LeadService) ListLeads(ctx context.Context, status string) ([]model.Lead, error) {
	if status != "" && !validLeadStatuses[status] {
		return nil, fmt.Errorf("%w: invalid status %q", ErrInvalidInput, status)
	}
	return s.store.ListLeads(ctx, status)
}

func (s *LeadService) UpdateLead(ctx context.Context, id int64, req model.UpdateLeadRequest) (*model.Lead, error) {
	if req.Status != nil {
		st := strings.ToLower(strings.TrimSpace(*req.Status))
		if !validLeadStatuses[st] {
			return nil, fmt.Errorf("%w: invalid status %q", ErrInvalidInput, *req.Status)
		}
		req.Status = &st
	}
	return s.store.UpdateLead(ctx, id, req.Status, req.ManagerNotes)
}
