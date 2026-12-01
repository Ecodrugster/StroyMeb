package handler_test

import (
	"bytes"
	"encoding/json"
	"io"
	"log/slog"
	"net/http"
	"net/http/httptest"
	"testing"
	"time"

	"stroymeb/backend/internal/handler"
	"stroymeb/backend/internal/middleware"
	"stroymeb/backend/internal/model"
	"stroymeb/backend/internal/notifier"
	"stroymeb/backend/internal/repository/memory"
	"stroymeb/backend/internal/service"
	"stroymeb/backend/internal/storage"
)

func newTestRouter(t *testing.T) http.Handler {
	t.Helper()
	store, err := memory.NewSeeded("admin@stroymeb.kz", "ChangeMe123!")
	if err != nil {
		t.Fatalf("init store: %v", err)
	}
	logger := slog.New(slog.NewTextHandler(io.Discard, nil))
	uploader, err := storage.NewLocalUploader(t.TempDir(), "http://localhost:8080")
	if err != nil {
		t.Fatalf("init uploader: %v", err)
	}

	calcSvc := service.NewCalculatorService(store)
	leadSvc := service.NewLeadService(store, notifier.NewTelegram("", "", logger), logger)
	authSvc := service.NewAuthService(store, "test-secret-key", time.Hour)

	return handler.NewRouter(handler.RouterDeps{
		Public:      handler.NewPublicHandler(store, calcSvc, leadSvc, logger),
		Auth:        handler.NewAuthHandler(authSvc, false, logger),
		Admin:       handler.NewAdminHandler(store, leadSvc, uploader, logger),
		AuthService: authSvc,
		LeadLimiter: middleware.NewRateLimiter(5, 10*time.Minute),
	})
}

func TestAuthAndAdminProtection(t *testing.T) {
	r := newTestRouter(t)

	// 1. Unauthenticated request to admin route must return 401
	req := httptest.NewRequest(http.MethodGet, "/api/v1/admin/leads", nil)
	rec := httptest.NewRecorder()
	r.ServeHTTP(rec, req)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for unauthenticated admin route, got %d", rec.Code)
	}

	// 2. Wrong credentials -> 401
	badLogin := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(`{"email":"admin@stroymeb.kz","password":"wrong"}`))
	rec = httptest.NewRecorder()
	r.ServeHTTP(rec, badLogin)
	if rec.Code != http.StatusUnauthorized {
		t.Fatalf("expected 401 for wrong password, got %d", rec.Code)
	}

	// 3. Valid login sets httpOnly session cookie
	goodLogin := httptest.NewRequest(http.MethodPost, "/api/v1/auth/login", bytes.NewBufferString(`{"email":"admin@stroymeb.kz","password":"ChangeMe123!"}`))
	rec = httptest.NewRecorder()
	r.ServeHTTP(rec, goodLogin)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 on login, got %d: %s", rec.Code, rec.Body.String())
	}
	cookies := rec.Result().Cookies()
	var sessionCookie *http.Cookie
	for _, c := range cookies {
		if c.Name == middleware.AuthCookieName {
			sessionCookie = c
		}
	}
	if sessionCookie == nil || !sessionCookie.HttpOnly {
		t.Fatalf("expected httpOnly session cookie, got %+v", cookies)
	}

	// 4. Authenticated /auth/me succeeds
	meReq := httptest.NewRequest(http.MethodGet, "/api/v1/auth/me", nil)
	meReq.AddCookie(sessionCookie)
	rec = httptest.NewRecorder()
	r.ServeHTTP(rec, meReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 on /auth/me, got %d", rec.Code)
	}

	// 5. Update company settings and confirm public /settings?lang=kk reflects update
	updatePayload := model.SiteSettings{
		CompanyName:    "Almaty Mebel Studio",
		TaglineRU:      "Мебель на заказ в Алматы",
		TaglineKK:      "Алматыда тапсырыспен жиһаз",
		Phone:          "+7 (701) 999-88-77",
		WhatsAppPhone:  "77019998877",
		AddressRU:      "Алматы, ул. Абая 100",
		AddressKK:      "Алматы, Абай даңғылы 100",
		WorkingHoursRU: "Пн-Сб 09:00-19:00",
		WorkingHoursKK: "Дс-Сб 09:00-19:00",
	}
	b, _ := json.Marshal(updatePayload)
	putReq := httptest.NewRequest(http.MethodPut, "/api/v1/admin/settings", bytes.NewReader(b))
	putReq.AddCookie(sessionCookie)
	rec = httptest.NewRecorder()
	r.ServeHTTP(rec, putReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 updating settings, got %d: %s", rec.Code, rec.Body.String())
	}

	pubReq := httptest.NewRequest(http.MethodGet, "/api/v1/settings?lang=kk", nil)
	rec = httptest.NewRecorder()
	r.ServeHTTP(rec, pubReq)
	if rec.Code != http.StatusOK {
		t.Fatalf("expected 200 on public settings, got %d", rec.Code)
	}
	var pub model.PublicSiteSettings
	if err := json.Unmarshal(rec.Body.Bytes(), &pub); err != nil {
		t.Fatalf("unmarshal public settings: %v", err)
	}
	if pub.CompanyName != "Almaty Mebel Studio" || pub.Address != "Алматы, Абай даңғылы 100" {
		t.Fatalf("unexpected public settings: %+v", pub)
	}
}
