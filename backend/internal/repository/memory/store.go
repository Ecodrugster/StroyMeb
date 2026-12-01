package memory

import (
	"context"
	"sort"
	"strings"
	"sync"
	"time"

	"golang.org/x/crypto/bcrypt"

	"stroymeb/backend/internal/model"
	"stroymeb/backend/internal/repository"
	"stroymeb/backend/internal/seeddata"
)

// Store is a thread-safe in-memory implementation of repository.Store
// used for unit tests and local preview when PostgreSQL is unavailable.
type Store struct {
	mu           sync.RWMutex
	users        []model.User
	settings     model.SiteSettings
	categories   []model.Category
	projects     []model.Project
	rates        []model.CalculatorRate
	leads        []model.Lead
	reviews      []model.Review
	faqs         []model.FAQItem
	nextUserID   int64
	nextProjID   int64
	nextImgID    int64
	nextLeadID   int64
}

func NewSeeded(adminEmail, adminPassword string) (*Store, error) {
	hash, err := bcrypt.GenerateFromPassword([]byte(adminPassword), bcrypt.DefaultCost)
	if err != nil {
		return nil, err
	}

	s := &Store{
		settings:   seeddata.DefaultSettings(),
		categories: seeddata.DefaultCategories(),
		projects:   seeddata.DefaultProjects(),
		rates:      seeddata.DefaultCalculatorRates(),
		reviews:    seeddata.DefaultReviews(),
		faqs:       seeddata.DefaultFAQ(),
		users: []model.User{
			{
				ID:           1,
				Email:        adminEmail,
				PasswordHash: string(hash),
				Role:         "admin",
				CreatedAt:    time.Now().UTC(),
			},
		},
		leads:      make([]model.Lead, 0),
		nextUserID: 2,
		nextProjID: 100,
		nextImgID:  100,
		nextLeadID: 1,
	}
	return s, nil
}

func (s *Store) Ping(_ context.Context) error { return nil }
func (s *Store) Close()                       {}

func (s *Store) GetUserByEmail(_ context.Context, email string) (*model.User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, u := range s.users {
		if strings.EqualFold(u.Email, email) {
			cp := u
			return &cp, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (s *Store) GetUserByID(_ context.Context, id int64) (*model.User, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, u := range s.users {
		if u.ID == id {
			cp := u
			return &cp, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (s *Store) UpsertAdminUser(_ context.Context, email, passwordHash, role string) (*model.User, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i := range s.users {
		if strings.EqualFold(s.users[i].Email, email) {
			s.users[i].PasswordHash = passwordHash
			s.users[i].Role = role
			cp := s.users[i]
			return &cp, nil
		}
	}
	u := model.User{
		ID:           s.nextUserID,
		Email:        email,
		PasswordHash: passwordHash,
		Role:         role,
		CreatedAt:    time.Now().UTC(),
	}
	s.nextUserID++
	s.users = append(s.users, u)
	return &u, nil
}

func (s *Store) GetSettings(_ context.Context) (*model.SiteSettings, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	cp := s.settings
	return &cp, nil
}

func (s *Store) UpdateSettings(_ context.Context, settings model.SiteSettings) (*model.SiteSettings, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	settings.ID = 1
	settings.UpdatedAt = time.Now().UTC()
	s.settings = settings
	cp := s.settings
	return &cp, nil
}

func (s *Store) ListCategories(_ context.Context, activeOnly bool) ([]model.Category, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]model.Category, 0, len(s.categories))
	for _, c := range s.categories {
		if activeOnly && !c.IsActive {
			continue
		}
		out = append(out, c)
	}
	sort.Slice(out, func(i, j int) bool {
		if out[i].SortOrder != out[j].SortOrder {
			return out[i].SortOrder < out[j].SortOrder
		}
		return out[i].ID < out[j].ID
	})
	return out, nil
}

func (s *Store) GetCategoryBySlug(_ context.Context, slug string) (*model.Category, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, c := range s.categories {
		if c.Slug == slug {
			cp := c
			return &cp, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (s *Store) findCategoryLocked(id int64) (model.Category, bool) {
	for _, c := range s.categories {
		if c.ID == id {
			return c, true
		}
	}
	return model.Category{}, false
}

func cloneProject(p model.Project) model.Project {
	cp := p
	if p.PriceKZT != nil {
		v := *p.PriceKZT
		cp.PriceKZT = &v
	}
	cp.Images = make([]model.ProjectImage, len(p.Images))
	copy(cp.Images, p.Images)
	return cp
}

func (s *Store) ListProjects(_ context.Context, filter model.ProjectFilter) ([]model.Project, int, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()

	filtered := make([]model.Project, 0)
	for _, p := range s.projects {
		if filter.PublishedOnly && !p.IsPublished {
			continue
		}
		if filter.FeaturedOnly && !p.IsFeatured {
			continue
		}
		if filter.CategorySlug != "" && p.CategorySlug != filter.CategorySlug {
			continue
		}
		filtered = append(filtered, cloneProject(p))
	}

	sort.Slice(filtered, func(i, j int) bool {
		if filtered[i].IsFeatured != filtered[j].IsFeatured {
			return filtered[i].IsFeatured
		}
		if !filtered[i].CreatedAt.Equal(filtered[j].CreatedAt) {
			return filtered[i].CreatedAt.After(filtered[j].CreatedAt)
		}
		return filtered[i].ID > filtered[j].ID
	})

	total := len(filtered)
	page := filter.Page
	if page < 1 {
		page = 1
	}
	limit := filter.Limit
	if limit <= 0 {
		limit = 12
	}
	start := (page - 1) * limit
	if start >= total {
		return []model.Project{}, total, nil
	}
	end := start + limit
	if end > total {
		end = total
	}
	return filtered[start:end], total, nil
}

func (s *Store) GetProjectBySlug(_ context.Context, slug string, publishedOnly bool) (*model.Project, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, p := range s.projects {
		if p.Slug == slug {
			if publishedOnly && !p.IsPublished {
				return nil, repository.ErrNotFound
			}
			cp := cloneProject(p)
			return &cp, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (s *Store) GetProjectByID(_ context.Context, id int64) (*model.Project, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, p := range s.projects {
		if p.ID == id {
			cp := cloneProject(p)
			return &cp, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (s *Store) CreateProject(_ context.Context, p model.Project) (*model.Project, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for _, existing := range s.projects {
		if existing.Slug == p.Slug {
			return nil, repository.ErrConflict
		}
	}
	cat, ok := s.findCategoryLocked(p.CategoryID)
	if !ok {
		return nil, repository.ErrNotFound
	}
	p.ID = s.nextProjID
	s.nextProjID++
	p.CategorySlug = cat.Slug
	p.CategoryTitleRU = cat.TitleRU
	p.CategoryTitleKK = cat.TitleKK
	p.CreatedAt = time.Now().UTC()
	for i := range p.Images {
		p.Images[i].ID = s.nextImgID
		s.nextImgID++
		p.Images[i].ProjectID = p.ID
		p.Images[i].SortOrder = i + 1
	}
	s.projects = append(s.projects, cloneProject(p))
	cp := cloneProject(p)
	return &cp, nil
}

func (s *Store) UpdateProject(_ context.Context, p model.Project) (*model.Project, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	idx := -1
	for i, existing := range s.projects {
		if existing.ID == p.ID {
			idx = i
		} else if existing.Slug == p.Slug {
			return nil, repository.ErrConflict
		}
	}
	if idx == -1 {
		return nil, repository.ErrNotFound
	}
	cat, ok := s.findCategoryLocked(p.CategoryID)
	if !ok {
		return nil, repository.ErrNotFound
	}
	p.CategorySlug = cat.Slug
	p.CategoryTitleRU = cat.TitleRU
	p.CategoryTitleKK = cat.TitleKK
	p.CreatedAt = s.projects[idx].CreatedAt
	for i := range p.Images {
		p.Images[i].ID = s.nextImgID
		s.nextImgID++
		p.Images[i].ProjectID = p.ID
		p.Images[i].SortOrder = i + 1
	}
	s.projects[idx] = cloneProject(p)
	cp := cloneProject(p)
	return &cp, nil
}

func (s *Store) DeleteProject(_ context.Context, id int64) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, existing := range s.projects {
		if existing.ID == id {
			s.projects = append(s.projects[:i], s.projects[i+1:]...)
			return nil
		}
	}
	return repository.ErrNotFound
}

func cloneRate(r model.CalculatorRate) model.CalculatorRate {
	cp := r
	cp.FacadeMultipliers = make(map[string]float64, len(r.FacadeMultipliers))
	for k, v := range r.FacadeMultipliers {
		cp.FacadeMultipliers[k] = v
	}
	cp.HardwareMultipliers = make(map[string]float64, len(r.HardwareMultipliers))
	for k, v := range r.HardwareMultipliers {
		cp.HardwareMultipliers[k] = v
	}
	return cp
}

func (s *Store) ListCalculatorRates(_ context.Context) ([]model.CalculatorRate, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]model.CalculatorRate, 0, len(s.rates))
	for _, r := range s.rates {
		out = append(out, cloneRate(r))
	}
	return out, nil
}

func (s *Store) GetCalculatorRateByCategory(_ context.Context, categorySlug string) (*model.CalculatorRate, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, r := range s.rates {
		if r.CategorySlug == categorySlug {
			cp := cloneRate(r)
			return &cp, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (s *Store) UpdateCalculatorRate(_ context.Context, rate model.CalculatorRate) (*model.CalculatorRate, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i, existing := range s.rates {
		if existing.ID == rate.ID {
			rate.CategorySlug = existing.CategorySlug
			rate.UpdatedAt = time.Now().UTC()
			s.rates[i] = cloneRate(rate)
			cp := cloneRate(s.rates[i])
			return &cp, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (s *Store) CreateLead(_ context.Context, lead model.Lead) (*model.Lead, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	now := time.Now().UTC()
	lead.ID = s.nextLeadID
	s.nextLeadID++
	lead.CreatedAt = now
	lead.UpdatedAt = now
	s.leads = append(s.leads, lead)
	cp := lead
	return &cp, nil
}

func (s *Store) ListLeads(_ context.Context, status string) ([]model.Lead, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]model.Lead, 0, len(s.leads))
	for _, l := range s.leads {
		if status != "" && l.Status != status {
			continue
		}
		out = append(out, l)
	}
	sort.Slice(out, func(i, j int) bool {
		if !out[i].CreatedAt.Equal(out[j].CreatedAt) {
			return out[i].CreatedAt.After(out[j].CreatedAt)
		}
		return out[i].ID > out[j].ID
	})
	return out, nil
}

func (s *Store) GetLeadByID(_ context.Context, id int64) (*model.Lead, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	for _, l := range s.leads {
		if l.ID == id {
			cp := l
			return &cp, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (s *Store) UpdateLead(_ context.Context, id int64, status *string, managerNotes *string) (*model.Lead, error) {
	s.mu.Lock()
	defer s.mu.Unlock()
	for i := range s.leads {
		if s.leads[i].ID == id {
			if status != nil {
				s.leads[i].Status = *status
			}
			if managerNotes != nil {
				s.leads[i].ManagerNotes = *managerNotes
			}
			s.leads[i].UpdatedAt = time.Now().UTC()
			cp := s.leads[i]
			return &cp, nil
		}
	}
	return nil, repository.ErrNotFound
}

func (s *Store) ListReviews(_ context.Context, publishedOnly bool) ([]model.Review, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]model.Review, 0, len(s.reviews))
	for _, r := range s.reviews {
		if publishedOnly && !r.IsPublished {
			continue
		}
		out = append(out, r)
	}
	return out, nil
}

func (s *Store) ListFAQ(_ context.Context, publishedOnly bool) ([]model.FAQItem, error) {
	s.mu.RLock()
	defer s.mu.RUnlock()
	out := make([]model.FAQItem, 0, len(s.faqs))
	for _, f := range s.faqs {
		if publishedOnly && !f.IsPublished {
			continue
		}
		out = append(out, f)
	}
	return out, nil
}
