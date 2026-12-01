package middleware

import (
	"context"
	"encoding/json"
	"net/http"
	"strings"

	"stroymeb/backend/internal/service"
)

const AuthCookieName = "stroymeb_session"

type ctxKey string

const claimsContextKey ctxKey = "auth_claims"

func ClaimsFromContext(ctx context.Context) (*service.AuthClaims, bool) {
	c, ok := ctx.Value(claimsContextKey).(*service.AuthClaims)
	return c, ok
}

func RequireAuth(authService *service.AuthService) func(http.Handler) http.Handler {
	return func(next http.Handler) http.Handler {
		return http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
			tokenStr := ""
			if cookie, err := r.Cookie(AuthCookieName); err == nil {
				tokenStr = cookie.Value
			}
			if tokenStr == "" {
				authHeader := r.Header.Get("Authorization")
				if strings.HasPrefix(authHeader, "Bearer ") {
					tokenStr = strings.TrimSpace(strings.TrimPrefix(authHeader, "Bearer "))
				}
			}

			claims, err := authService.ParseToken(tokenStr)
			if err != nil {
				w.Header().Set("Content-Type", "application/json; charset=utf-8")
				w.WriteHeader(http.StatusUnauthorized)
				_ = json.NewEncoder(w).Encode(map[string]string{"error": "authentication required"})
				return
			}

			ctx := context.WithValue(r.Context(), claimsContextKey, claims)
			next.ServeHTTP(w, r.WithContext(ctx))
		})
	}
}
