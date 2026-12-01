package middleware

import (
	"testing"
	"time"
)

func TestRateLimiterWindow(t *testing.T) {
	now := time.Date(2026, 1, 1, 12, 0, 0, 0, time.UTC)
	rl := NewRateLimiter(5, 10*time.Minute)
	rl.nowFn = func() time.Time { return now }

	for i := 0; i < 5; i++ {
		if !rl.Allow("192.168.1.10") {
			t.Fatalf("request %d should be allowed", i+1)
		}
	}
	if rl.Allow("192.168.1.10") {
		t.Fatal("6th request within 10 minutes must be blocked")
	}
	// Different IP is unaffected
	if !rl.Allow("192.168.1.11") {
		t.Fatal("different IP should be allowed")
	}
	// After 10 minutes window expires
	now = now.Add(10*time.Minute + time.Second)
	if !rl.Allow("192.168.1.10") {
		t.Fatal("request after window expiry should be allowed")
	}
}
