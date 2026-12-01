package service_test

import (
	"context"
	"errors"
	"io"
	"log/slog"
	"sync/atomic"
	"testing"
	"time"

	"stroymeb/backend/internal/model"
	"stroymeb/backend/internal/repository/memory"
	"stroymeb/backend/internal/service"
)

type spyNotifier struct {
	called atomic.Int32
}

func (s *spyNotifier) NotifyNewLead(_ context.Context, _ model.Lead) error {
	s.called.Add(1)
	return nil
}

func TestNormalizeKZPhone(t *testing.T) {
	valid := map[string]string{
		"+7 (701) 234-56-78": "+77012345678",
		"8 777 111 22 33":    "+77771112233",
		"7051234567":         "+77051234567",
	}
	for in, want := range valid {
		got, err := service.NormalizeKZPhone(in)
		if err != nil {
			t.Errorf("NormalizeKZPhone(%q) unexpected err: %v", in, err)
		}
		if got != want {
			t.Errorf("NormalizeKZPhone(%q) = %q, want %q", in, got, want)
		}
	}

	for _, bad := range []string{"", "12345", "+1 555 000 1111", "abc"} {
		if _, err := service.NormalizeKZPhone(bad); !errors.Is(err, service.ErrInvalidInput) {
			t.Errorf("NormalizeKZPhone(%q) expected ErrInvalidInput, got %v", bad, err)
		}
	}
}

func TestCreateLeadValidationAndHoneypot(t *testing.T) {
	store, _ := memory.NewSeeded("admin@test.kz", "Secret123!")
	spy := &spyNotifier{}
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	svc := service.NewLeadService(store, spy, logger)

	// Honeypot triggered
	_, err := svc.CreateLead(context.Background(), model.CreateLeadRequest{
		Name:    "Bot",
		Phone:   "+77011234567",
		Website: "https://spam.example",
	})
	if !errors.Is(err, service.ErrSpamDetected) {
		t.Fatalf("expected ErrSpamDetected, got %v", err)
	}

	// Valid KK lead
	lead, err := svc.CreateLead(context.Background(), model.CreateLeadRequest{
		Name:           "Айдын",
		Phone:          "+7 (707) 555-44-33",
		Locale:         "kk",
		DistrictAlmaty: "Бостандық",
		Source:         "calculator",
	})
	if err != nil {
		t.Fatalf("CreateLead failed: %v", err)
	}
	if lead.Locale != model.LocaleKK {
		t.Errorf("expected locale kk, got %s", lead.Locale)
	}
	if lead.Phone != "+77075554433" {
		t.Errorf("expected normalized phone, got %s", lead.Phone)
	}

	// Wait briefly for async notification goroutine
	deadline := time.Now().Add(500 * time.Millisecond)
	for spy.called.Load() == 0 && time.Now().Before(deadline) {
		time.Sleep(10 * time.Millisecond)
	}
	if spy.called.Load() != 1 {
		t.Errorf("expected notifier to be called once, got %d", spy.called.Load())
	}
}
