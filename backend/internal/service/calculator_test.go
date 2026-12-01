package service_test

import (
	"context"
	"errors"
	"testing"

	"stroymeb/backend/internal/model"
	"stroymeb/backend/internal/repository/memory"
	"stroymeb/backend/internal/service"
)

func TestCalculatorEstimate(t *testing.T) {
	store, err := memory.NewSeeded("admin@test.kz", "Secret123!")
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	calc := service.NewCalculatorService(store)

	resp, err := calc.Estimate(context.Background(), model.CalculatorEstimateRequest{
		CategorySlug: "kitchens",
		Meters:       3.5,
		Facade:       "enamel",
		Hardware:     "blum",
		Layout:       "l_shaped",
		HasTallUnits: true,
		HasLighting:  true,
	})
	if err != nil {
		t.Fatalf("Estimate failed: %v", err)
	}
	if resp.Currency != "KZT" {
		t.Errorf("expected currency KZT, got %s", resp.Currency)
	}
	if resp.MinKZT <= 0 || resp.MaxKZT <= resp.MinKZT {
		t.Errorf("invalid range: min=%d max=%d", resp.MinKZT, resp.MaxKZT)
	}
	if resp.EstimatedDays < 14 {
		t.Errorf("expected estimated days >= 14, got %d", resp.EstimatedDays)
	}

	// Invalid meters
	_, err = calc.Estimate(context.Background(), model.CalculatorEstimateRequest{
		CategorySlug: "kitchens",
		Meters:       0.2,
		Facade:       "mdf",
		Hardware:     "blum",
	})
	if !errors.Is(err, service.ErrInvalidInput) {
		t.Errorf("expected ErrInvalidInput for low meters, got %v", err)
	}

	// Config localization
	cfgKK, err := calc.GetPublicConfig(context.Background(), model.LocaleKK)
	if err != nil {
		t.Fatalf("GetPublicConfig failed: %v", err)
	}
	if len(cfgKK) == 0 || cfgKK[0].CategoryTitle == "" {
		t.Fatalf("expected localized calculator categories")
	}
}
