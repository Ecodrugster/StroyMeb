package model

import "testing"

func TestParseLocale(t *testing.T) {
	cases := []struct {
		in   string
		want Locale
	}{
		{"", LocaleRU},
		{"ru", LocaleRU},
		{"RU", LocaleRU},
		{"kk", LocaleKK},
		{"KK", LocaleKK},
		{"kz", LocaleKK},
		{"en", LocaleRU},
	}
	for _, tc := range cases {
		if got := ParseLocale(tc.in); got != tc.want {
			t.Errorf("ParseLocale(%q) = %q, want %q", tc.in, got, tc.want)
		}
	}
}

func TestPickLocalizedFallback(t *testing.T) {
	if got := PickLocalized(LocaleKK, "Кухни", "Ас үй жиһазы"); got != "Ас үй жиһазы" {
		t.Fatalf("expected kk translation, got %q", got)
	}
	if got := PickLocalized(LocaleKK, "Кухни", "   "); got != "Кухни" {
		t.Fatalf("expected fallback to ru when kk empty, got %q", got)
	}
	if got := PickLocalized(LocaleRU, "Кухни", "Ас үй жиһазы"); got != "Кухни" {
		t.Fatalf("expected ru translation, got %q", got)
	}
}
