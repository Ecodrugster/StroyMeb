package service

import (
	"context"
	"errors"
	"fmt"
	"math"
	"sort"

	"stroymeb/backend/internal/model"
	"stroymeb/backend/internal/repository"
)

var (
	ErrInvalidInput = errors.New("invalid input")
)

type CalculatorService struct {
	store repository.Store
}

func NewCalculatorService(store repository.Store) *CalculatorService {
	return &CalculatorService{store: store}
}

var facadeLabelsRU = map[string]string{
	"ldsp":   "ЛДСП Egger",
	"mdf":    "МДФ в плёнке / AGT",
	"enamel": "МДФ в матовой эмали",
	"veneer": "Натуральный шпон",
}

var facadeLabelsKK = map[string]string{
	"ldsp":   "ЛДСП Egger",
	"mdf":    "МДФ үлдір / AGT",
	"enamel": "Күңгірт эмальді МДФ",
	"veneer": "Табиғи шпон",
}

var hardwareLabelsRU = map[string]string{
	"standard": "Базовая с доводчиками",
	"hettich":  "Hettich (Германия)",
	"blum":     "Blum (Австрия)",
}

var hardwareLabelsKK = map[string]string{
	"standard": "Базалық (баяулатқышпен)",
	"hettich":  "Hettich (Германия)",
	"blum":     "Blum (Австрия)",
}

func (s *CalculatorService) GetPublicConfig(ctx context.Context, lang model.Locale) ([]model.PublicCalculatorCategory, error) {
	cats, err := s.store.ListCategories(ctx, true)
	if err != nil {
		return nil, err
	}
	rates, err := s.store.ListCalculatorRates(ctx)
	if err != nil {
		return nil, err
	}

	rateBySlug := make(map[string]model.CalculatorRate, len(rates))
	for _, r := range rates {
		rateBySlug[r.CategorySlug] = r
	}

	out := make([]model.PublicCalculatorCategory, 0, len(cats))
	for _, c := range cats {
		r, ok := rateBySlug[c.Slug]
		if !ok {
			continue
		}
		out = append(out, model.PublicCalculatorCategory{
			CategorySlug:        c.Slug,
			CategoryTitle:       model.PickLocalized(lang, c.TitleRU, c.TitleKK),
			BaseRatePerMeterKZT: r.BaseRatePerMeterKZT,
			Facades:             buildOptions(r.FacadeMultipliers, facadeLabelsRU, facadeLabelsKK, lang),
			Hardware:            buildOptions(r.HardwareMultipliers, hardwareLabelsRU, hardwareLabelsKK, lang),
		})
	}
	return out, nil
}

func buildOptions(mults map[string]float64, labelsRU, labelsKK map[string]string, lang model.Locale) []model.CalculatorOption {
	opts := make([]model.CalculatorOption, 0, len(mults))
	for code, mult := range mults {
		ru := labelsRU[code]
		if ru == "" {
			ru = code
		}
		kk := labelsKK[code]
		opts = append(opts, model.CalculatorOption{
			Code:       code,
			Label:      model.PickLocalized(lang, ru, kk),
			Multiplier: mult,
		})
	}
	sort.Slice(opts, func(i, j int) bool {
		if opts[i].Multiplier != opts[j].Multiplier {
			return opts[i].Multiplier < opts[j].Multiplier
		}
		return opts[i].Code < opts[j].Code
	})
	return opts
}

func (s *CalculatorService) Estimate(ctx context.Context, req model.CalculatorEstimateRequest) (*model.CalculatorEstimateResponse, error) {
	if req.CategorySlug == "" {
		return nil, fmt.Errorf("%w: category_slug is required", ErrInvalidInput)
	}
	if req.Meters < 0.8 || req.Meters > 30 {
		return nil, fmt.Errorf("%w: meters must be between 0.8 and 30", ErrInvalidInput)
	}

	rate, err := s.store.GetCalculatorRateByCategory(ctx, req.CategorySlug)
	if err != nil {
		return nil, err
	}

	facadeMult, ok := rate.FacadeMultipliers[req.Facade]
	if !ok {
		return nil, fmt.Errorf("%w: unknown facade %q", ErrInvalidInput, req.Facade)
	}
	hwMult, ok := rate.HardwareMultipliers[req.Hardware]
	if !ok {
		return nil, fmt.Errorf("%w: unknown hardware %q", ErrInvalidInput, req.Hardware)
	}

	layoutMult := 1.0
	switch req.Layout {
	case "", "straight":
		layoutMult = 1.0
	case "l_shaped":
		layoutMult = 1.12
	case "u_shaped", "island":
		layoutMult = 1.22
	default:
		return nil, fmt.Errorf("%w: unknown layout %q", ErrInvalidInput, req.Layout)
	}

	baseTotal := float64(rate.BaseRatePerMeterKZT) * req.Meters * facadeMult * hwMult * layoutMult
	if req.HasTallUnits {
		baseTotal += 95000
	}
	if req.HasLighting {
		baseTotal += 45000
	}

	// Return a realistic +/- 8% estimate range rounded to nearest 5,000 KZT
	minKZT := roundToNearest5000(baseTotal * 0.92)
	maxKZT := roundToNearest5000(baseTotal * 1.08)
	if maxKZT <= minKZT {
		maxKZT = minKZT + 10000
	}

	days := 14
	if req.Facade == "enamel" || req.Facade == "veneer" {
		days = 22
	} else if req.Meters >= 4.5 {
		days = 18
	}

	return &model.CalculatorEstimateResponse{
		CategorySlug:   req.CategorySlug,
		MinKZT:         minKZT,
		MaxKZT:         maxKZT,
		EstimatedDays:  days,
		Currency:       "KZT",
		BaseRatePerMtr: rate.BaseRatePerMeterKZT,
	}, nil
}

func roundToNearest5000(v float64) int64 {
	return int64(math.Round(v/5000.0)) * 5000
}
