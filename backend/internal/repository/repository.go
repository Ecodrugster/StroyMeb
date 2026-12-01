package repository

import (
	"context"
	"errors"

	"stroymeb/backend/internal/model"
)

var (
	ErrNotFound = errors.New("record not found")
	ErrConflict = errors.New("record already exists")
)

type Store interface {
	Ping(ctx context.Context) error
	Close()

	// Users
	GetUserByEmail(ctx context.Context, email string) (*model.User, error)
	GetUserByID(ctx context.Context, id int64) (*model.User, error)
	UpsertAdminUser(ctx context.Context, email, passwordHash, role string) (*model.User, error)

	// Site Settings
	GetSettings(ctx context.Context) (*model.SiteSettings, error)
	UpdateSettings(ctx context.Context, settings model.SiteSettings) (*model.SiteSettings, error)

	// Categories
	ListCategories(ctx context.Context, activeOnly bool) ([]model.Category, error)
	GetCategoryBySlug(ctx context.Context, slug string) (*model.Category, error)

	// Projects
	ListProjects(ctx context.Context, filter model.ProjectFilter) ([]model.Project, int, error)
	GetProjectBySlug(ctx context.Context, slug string, publishedOnly bool) (*model.Project, error)
	GetProjectByID(ctx context.Context, id int64) (*model.Project, error)
	CreateProject(ctx context.Context, project model.Project) (*model.Project, error)
	UpdateProject(ctx context.Context, project model.Project) (*model.Project, error)
	DeleteProject(ctx context.Context, id int64) error

	// Calculator Rates
	ListCalculatorRates(ctx context.Context) ([]model.CalculatorRate, error)
	GetCalculatorRateByCategory(ctx context.Context, categorySlug string) (*model.CalculatorRate, error)
	UpdateCalculatorRate(ctx context.Context, rate model.CalculatorRate) (*model.CalculatorRate, error)

	// Leads
	CreateLead(ctx context.Context, lead model.Lead) (*model.Lead, error)
	ListLeads(ctx context.Context, status string) ([]model.Lead, error)
	GetLeadByID(ctx context.Context, id int64) (*model.Lead, error)
	UpdateLead(ctx context.Context, id int64, status *string, managerNotes *string) (*model.Lead, error)

	// Reviews & FAQ
	ListReviews(ctx context.Context, publishedOnly bool) ([]model.Review, error)
	ListFAQ(ctx context.Context, publishedOnly bool) ([]model.FAQItem, error)
}
