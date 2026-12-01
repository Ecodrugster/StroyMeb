package model

import (
	"encoding/json"
	"strings"
	"time"
)

type Locale string

const (
	LocaleRU Locale = "ru"
	LocaleKK Locale = "kk"
)

func ParseLocale(raw string) Locale {
	switch strings.ToLower(strings.TrimSpace(raw)) {
	case "kk", "kz":
		return LocaleKK
	default:
		return LocaleRU
	}
}

// PickLocalized returns the Kazakh text when lang is kk and non-empty,
// otherwise safely falling back to Russian.
func PickLocalized(lang Locale, ru, kk string) string {
	if lang == LocaleKK && strings.TrimSpace(kk) != "" {
		return kk
	}
	return ru
}

type User struct {
	ID           int64     `json:"id"`
	Email        string    `json:"email"`
	PasswordHash string    `json:"-"`
	Role         string    `json:"role"`
	CreatedAt    time.Time `json:"created_at"`
}

// SiteSettings holds full bilingual company settings (stored in PostgreSQL site_settings).
type SiteSettings struct {
	ID             int16     `json:"id"`
	CompanyName    string    `json:"company_name"`
	TaglineRU      string    `json:"tagline_ru"`
	TaglineKK      string    `json:"tagline_kk"`
	Phone          string    `json:"phone"`
	WhatsAppPhone  string    `json:"whatsapp_phone"`
	InstagramURL   string    `json:"instagram_url"`
	TwoGISURL      string    `json:"twogis_url"`
	GoogleMapsURL  string    `json:"google_maps_url"`
	AddressRU      string    `json:"address_ru"`
	AddressKK      string    `json:"address_kk"`
	WorkingHoursRU string    `json:"working_hours_ru"`
	WorkingHoursKK string    `json:"working_hours_kk"`
	LegalInfoRU    string    `json:"legal_info_ru"`
	LegalInfoKK    string    `json:"legal_info_kk"`
	UpdatedAt      time.Time `json:"updated_at"`
}

type PublicSiteSettings struct {
	CompanyName   string `json:"company_name"`
	Tagline       string `json:"tagline"`
	Phone         string `json:"phone"`
	WhatsAppPhone string `json:"whatsapp_phone"`
	InstagramURL  string `json:"instagram_url"`
	TwoGISURL     string `json:"twogis_url"`
	GoogleMapsURL string `json:"google_maps_url"`
	Address       string `json:"address"`
	WorkingHours  string `json:"working_hours"`
	LegalInfo     string `json:"legal_info"`
}

func (s SiteSettings) ToPublic(lang Locale) PublicSiteSettings {
	return PublicSiteSettings{
		CompanyName:   s.CompanyName,
		Tagline:       PickLocalized(lang, s.TaglineRU, s.TaglineKK),
		Phone:         s.Phone,
		WhatsAppPhone: s.WhatsAppPhone,
		InstagramURL:  s.InstagramURL,
		TwoGISURL:     s.TwoGISURL,
		GoogleMapsURL: s.GoogleMapsURL,
		Address:       PickLocalized(lang, s.AddressRU, s.AddressKK),
		WorkingHours:  PickLocalized(lang, s.WorkingHoursRU, s.WorkingHoursKK),
		LegalInfo:     PickLocalized(lang, s.LegalInfoRU, s.LegalInfoKK),
	}
}

type Category struct {
	ID                 int64  `json:"id"`
	Slug               string `json:"slug"`
	TitleRU            string `json:"title_ru"`
	TitleKK            string `json:"title_kk"`
	ShortDescriptionRU string `json:"short_description_ru"`
	ShortDescriptionKK string `json:"short_description_kk"`
	SEOTitleRU         string `json:"seo_title_ru"`
	SEOTitleKK         string `json:"seo_title_kk"`
	SEODescriptionRU   string `json:"seo_description_ru"`
	SEODescriptionKK   string `json:"seo_description_kk"`
	PriceFromKZT       int64  `json:"price_from_kzt"`
	CoverURL           string `json:"cover_url"`
	SortOrder          int    `json:"sort_order"`
	IsActive           bool   `json:"is_active"`
}

type PublicCategory struct {
	ID               int64  `json:"id"`
	Slug             string `json:"slug"`
	Title            string `json:"title"`
	ShortDescription string `json:"short_description"`
	SEOTitle         string `json:"seo_title"`
	SEODescription   string `json:"seo_description"`
	PriceFromKZT     int64  `json:"price_from_kzt"`
	CoverURL         string `json:"cover_url"`
	SortOrder        int    `json:"sort_order"`
}

func (c Category) ToPublic(lang Locale) PublicCategory {
	return PublicCategory{
		ID:               c.ID,
		Slug:             c.Slug,
		Title:            PickLocalized(lang, c.TitleRU, c.TitleKK),
		ShortDescription: PickLocalized(lang, c.ShortDescriptionRU, c.ShortDescriptionKK),
		SEOTitle:         PickLocalized(lang, c.SEOTitleRU, c.SEOTitleKK),
		SEODescription:   PickLocalized(lang, c.SEODescriptionRU, c.SEODescriptionKK),
		PriceFromKZT:     c.PriceFromKZT,
		CoverURL:         c.CoverURL,
		SortOrder:        c.SortOrder,
	}
}

type ProjectImage struct {
	ID        int64  `json:"id"`
	ProjectID int64  `json:"project_id"`
	ImageURL  string `json:"image_url"`
	AltRU     string `json:"alt_ru"`
	AltKK     string `json:"alt_kk"`
	IsCover   bool   `json:"is_cover"`
	SortOrder int    `json:"sort_order"`
}

type PublicProjectImage struct {
	ID        int64  `json:"id"`
	ImageURL  string `json:"image_url"`
	Alt       string `json:"alt"`
	IsCover   bool   `json:"is_cover"`
	SortOrder int    `json:"sort_order"`
}

func (img ProjectImage) ToPublic(lang Locale) PublicProjectImage {
	return PublicProjectImage{
		ID:        img.ID,
		ImageURL:  img.ImageURL,
		Alt:       PickLocalized(lang, img.AltRU, img.AltKK),
		IsCover:   img.IsCover,
		SortOrder: img.SortOrder,
	}
}

type Project struct {
	ID                 int64          `json:"id"`
	CategoryID         int64          `json:"category_id"`
	CategorySlug       string         `json:"category_slug,omitempty"`
	CategoryTitleRU    string         `json:"category_title_ru,omitempty"`
	CategoryTitleKK    string         `json:"category_title_kk,omitempty"`
	Slug               string         `json:"slug"`
	TitleRU            string         `json:"title_ru"`
	TitleKK            string         `json:"title_kk"`
	LocationAlmatyRU   string         `json:"location_almaty_ru"`
	LocationAlmatyKK   string         `json:"location_almaty_kk"`
	DescriptionRU      string         `json:"description_ru"`
	DescriptionKK      string         `json:"description_kk"`
	MaterialsSummaryRU string         `json:"materials_summary_ru"`
	MaterialsSummaryKK string         `json:"materials_summary_kk"`
	HardwareSummaryRU  string         `json:"hardware_summary_ru"`
	HardwareSummaryKK  string         `json:"hardware_summary_kk"`
	Dimensions         string         `json:"dimensions"`
	ProductionDays     int            `json:"production_days"`
	PriceKZT           *int64         `json:"price_kzt"`
	IsFeatured         bool           `json:"is_featured"`
	IsPublished        bool           `json:"is_published"`
	CreatedAt          time.Time      `json:"created_at"`
	Images             []ProjectImage `json:"images"`
}

type PublicProject struct {
	ID               int64                `json:"id"`
	CategoryID       int64                `json:"category_id"`
	CategorySlug     string               `json:"category_slug"`
	CategoryTitle    string               `json:"category_title"`
	Slug             string               `json:"slug"`
	Title            string               `json:"title"`
	LocationAlmaty   string               `json:"location_almaty"`
	Description      string               `json:"description"`
	MaterialsSummary string               `json:"materials_summary"`
	HardwareSummary  string               `json:"hardware_summary"`
	Dimensions       string               `json:"dimensions"`
	ProductionDays   int                  `json:"production_days"`
	PriceKZT         *int64               `json:"price_kzt"`
	IsFeatured       bool                 `json:"is_featured"`
	CoverURL         string               `json:"cover_url"`
	Images           []PublicProjectImage `json:"images"`
	CreatedAt        time.Time            `json:"created_at"`
}

func (p Project) ToPublic(lang Locale) PublicProject {
	imgs := make([]PublicProjectImage, 0, len(p.Images))
	coverURL := ""
	for _, img := range p.Images {
		pubImg := img.ToPublic(lang)
		imgs = append(imgs, pubImg)
		if img.IsCover && coverURL == "" {
			coverURL = img.ImageURL
		}
	}
	if coverURL == "" && len(imgs) > 0 {
		coverURL = imgs[0].ImageURL
	}
	return PublicProject{
		ID:               p.ID,
		CategoryID:       p.CategoryID,
		CategorySlug:     p.CategorySlug,
		CategoryTitle:    PickLocalized(lang, p.CategoryTitleRU, p.CategoryTitleKK),
		Slug:             p.Slug,
		Title:            PickLocalized(lang, p.TitleRU, p.TitleKK),
		LocationAlmaty:   PickLocalized(lang, p.LocationAlmatyRU, p.LocationAlmatyKK),
		Description:      PickLocalized(lang, p.DescriptionRU, p.DescriptionKK),
		MaterialsSummary: PickLocalized(lang, p.MaterialsSummaryRU, p.MaterialsSummaryKK),
		HardwareSummary:  PickLocalized(lang, p.HardwareSummaryRU, p.HardwareSummaryKK),
		Dimensions:       p.Dimensions,
		ProductionDays:   p.ProductionDays,
		PriceKZT:         p.PriceKZT,
		IsFeatured:       p.IsFeatured,
		CoverURL:         coverURL,
		Images:           imgs,
		CreatedAt:        p.CreatedAt,
	}
}

type CalculatorRate struct {
	ID                  int64              `json:"id"`
	CategorySlug        string             `json:"category_slug"`
	BaseRatePerMeterKZT int64              `json:"base_rate_per_meter_kzt"`
	FacadeMultipliers   map[string]float64 `json:"facade_multipliers"`
	HardwareMultipliers map[string]float64 `json:"hardware_multipliers"`
	UpdatedAt           time.Time          `json:"updated_at"`
}

type CalculatorOption struct {
	Code       string  `json:"code"`
	Label      string  `json:"label"`
	Multiplier float64 `json:"multiplier"`
}

type PublicCalculatorCategory struct {
	CategorySlug        string             `json:"category_slug"`
	CategoryTitle       string             `json:"category_title"`
	BaseRatePerMeterKZT int64              `json:"base_rate_per_meter_kzt"`
	Facades             []CalculatorOption `json:"facades"`
	Hardware            []CalculatorOption `json:"hardware"`
}

type CalculatorEstimateRequest struct {
	CategorySlug string  `json:"category_slug"`
	Meters       float64 `json:"meters"`
	Facade       string  `json:"facade"`
	Hardware     string  `json:"hardware"`
	Layout       string  `json:"layout"`
	HasTallUnits bool    `json:"has_tall_units"`
	HasLighting  bool    `json:"has_lighting"`
}

type CalculatorEstimateResponse struct {
	CategorySlug   string `json:"category_slug"`
	MinKZT         int64  `json:"min_kzt"`
	MaxKZT         int64  `json:"max_kzt"`
	EstimatedDays  int    `json:"estimated_days"`
	Currency       string `json:"currency"`
	BaseRatePerMtr int64  `json:"base_rate_per_meter_kzt"`
}

type Lead struct {
	ID                int64           `json:"id"`
	Name              string          `json:"name"`
	Phone             string          `json:"phone"`
	Locale            Locale          `json:"locale"`
	DistrictAlmaty    string          `json:"district_almaty"`
	Source            string          `json:"source"`
	ProjectID         *int64          `json:"project_id"`
	CalculatorPayload json.RawMessage `json:"calculator_payload"`
	EstimatedMinKZT   *int64          `json:"estimated_min_kzt"`
	EstimatedMaxKZT   *int64          `json:"estimated_max_kzt"`
	Comment           string          `json:"comment"`
	Status            string          `json:"status"`
	ManagerNotes      string          `json:"manager_notes"`
	CreatedAt         time.Time       `json:"created_at"`
	UpdatedAt         time.Time       `json:"updated_at"`
}

type CreateLeadRequest struct {
	Name              string          `json:"name"`
	Phone             string          `json:"phone"`
	Locale            string          `json:"locale"`
	DistrictAlmaty    string          `json:"district_almaty"`
	Source            string          `json:"source"`
	ProjectID         *int64          `json:"project_id"`
	CalculatorPayload json.RawMessage `json:"calculator_payload"`
	EstimatedMinKZT   *int64          `json:"estimated_min_kzt"`
	EstimatedMaxKZT   *int64          `json:"estimated_max_kzt"`
	Comment           string          `json:"comment"`
	Website           string          `json:"website"` // Honeypot field
}

type UpdateLeadRequest struct {
	Status       *string `json:"status"`
	ManagerNotes *string `json:"manager_notes"`
}

type Review struct {
	ID               int64     `json:"id"`
	AuthorName       string    `json:"author_name"`
	DistrictOrItemRU string    `json:"district_or_item_ru"`
	DistrictOrItemKK string    `json:"district_or_item_kk"`
	Rating           int16     `json:"rating"`
	TextRU           string    `json:"text_ru"`
	TextKK           string    `json:"text_kk"`
	SourceURL        string    `json:"source_url"`
	IsPublished      bool      `json:"is_published"`
	CreatedAt        time.Time `json:"created_at"`
}

type PublicReview struct {
	ID             int64     `json:"id"`
	AuthorName     string    `json:"author_name"`
	DistrictOrItem string    `json:"district_or_item"`
	Rating         int16     `json:"rating"`
	Text           string    `json:"text"`
	SourceURL      string    `json:"source_url"`
	CreatedAt      time.Time `json:"created_at"`
}

func (r Review) ToPublic(lang Locale) PublicReview {
	return PublicReview{
		ID:             r.ID,
		AuthorName:     r.AuthorName,
		DistrictOrItem: PickLocalized(lang, r.DistrictOrItemRU, r.DistrictOrItemKK),
		Rating:         r.Rating,
		Text:           PickLocalized(lang, r.TextRU, r.TextKK),
		SourceURL:      r.SourceURL,
		CreatedAt:      r.CreatedAt,
	}
}

type FAQItem struct {
	ID          int64  `json:"id"`
	QuestionRU  string `json:"question_ru"`
	QuestionKK  string `json:"question_kk"`
	AnswerRU    string `json:"answer_ru"`
	AnswerKK    string `json:"answer_kk"`
	SortOrder   int    `json:"sort_order"`
	IsPublished bool   `json:"is_published"`
}

type PublicFAQItem struct {
	ID        int64  `json:"id"`
	Question  string `json:"question"`
	Answer    string `json:"answer"`
	SortOrder int    `json:"sort_order"`
}

func (f FAQItem) ToPublic(lang Locale) PublicFAQItem {
	return PublicFAQItem{
		ID:        f.ID,
		Question:  PickLocalized(lang, f.QuestionRU, f.QuestionKK),
		Answer:    PickLocalized(lang, f.AnswerRU, f.AnswerKK),
		SortOrder: f.SortOrder,
	}
}

type ProjectFilter struct {
	CategorySlug  string
	FeaturedOnly  bool
	PublishedOnly bool
	Page          int
	Limit         int
}

type PaginatedProjects struct {
	Items []PublicProject `json:"items"`
	Total int             `json:"total"`
	Page  int             `json:"page"`
	Limit int             `json:"limit"`
}

type CategoryWithProjects struct {
	Category PublicCategory  `json:"category"`
	Projects []PublicProject `json:"projects"`
}
