package handler

import (
	"net/http"
	"time"

	"github.com/go-chi/chi/v5"
	chimw "github.com/go-chi/chi/v5/middleware"
	"github.com/go-chi/cors"

	"stroymeb/backend/internal/middleware"
	"stroymeb/backend/internal/service"
)

type RouterDeps struct {
	Public         *PublicHandler
	Auth           *AuthHandler
	Admin          *AdminHandler
	AuthService    *service.AuthService
	LeadLimiter    *middleware.RateLimiter
	AllowedOrigins []string
	LocalUploadDir string
}

func NewRouter(deps RouterDeps) http.Handler {
	r := chi.NewRouter()

	r.Use(chimw.RequestID)
	r.Use(chimw.RealIP)
	r.Use(chimw.Recoverer)
	r.Use(chimw.Timeout(20 * time.Second))

	origins := deps.AllowedOrigins
	if len(origins) == 0 {
		origins = []string{"http://localhost:3000"}
	}
	r.Use(cors.Handler(cors.Options{
		AllowedOrigins:   origins,
		AllowedMethods:   []string{"GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"},
		AllowedHeaders:   []string{"Accept", "Authorization", "Content-Type"},
		ExposedHeaders:   []string{"Link"},
		AllowCredentials: true,
		MaxAge:           300,
	}))

	r.Get("/health", deps.Public.Health)

	// Serve local uploads in dev mode when S3 is not configured.
	if deps.LocalUploadDir != "" {
		fs := http.StripPrefix("/uploads/", http.FileServer(http.Dir(deps.LocalUploadDir)))
		r.Handle("/uploads/*", fs)
	}

	r.Route("/api/v1", func(r chi.Router) {
		// Public endpoints
		r.Get("/settings", deps.Public.GetSettings)
		r.Get("/categories", deps.Public.ListCategories)
		r.Get("/categories/{slug}", deps.Public.GetCategoryBySlug)
		r.Get("/projects", deps.Public.ListProjects)
		r.Get("/projects/{slug}", deps.Public.GetProjectBySlug)
		r.Get("/calculator/config", deps.Public.GetCalculatorConfig)
		r.Post("/calculator/estimate", deps.Public.EstimateCalculator)
		r.Get("/reviews", deps.Public.ListReviews)
		r.Get("/faq", deps.Public.ListFAQ)

		// Lead creation with IP rate limiting (5 req / 10 min)
		if deps.LeadLimiter != nil {
			r.With(deps.LeadLimiter.Middleware).Post("/leads", deps.Public.CreateLead)
		} else {
			r.Post("/leads", deps.Public.CreateLead)
		}

		// Auth endpoints
		r.Post("/auth/login", deps.Auth.Login)
		r.Post("/auth/logout", deps.Auth.Logout)
		r.With(middleware.RequireAuth(deps.AuthService)).Get("/auth/me", deps.Auth.Me)

		// Protected Admin endpoints
		r.Route("/admin", func(r chi.Router) {
			r.Use(middleware.RequireAuth(deps.AuthService))

			r.Get("/settings", deps.Admin.GetSettings)
			r.Put("/settings", deps.Admin.UpdateSettings)

			r.Get("/categories", deps.Admin.ListCategories)

			r.Get("/leads", deps.Admin.ListLeads)
			r.Patch("/leads/{id}", deps.Admin.UpdateLead)

			r.Get("/projects", deps.Admin.ListProjects)
			r.Post("/projects", deps.Admin.CreateProject)
			r.Put("/projects/{id}", deps.Admin.UpdateProject)
			r.Delete("/projects/{id}", deps.Admin.DeleteProject)

			r.Get("/calculator/rates", deps.Admin.ListCalculatorRates)
			r.Put("/calculator/rates/{id}", deps.Admin.UpdateCalculatorRate)

			r.Post("/upload", deps.Admin.UploadImage)
		})
	})

	return r
}
