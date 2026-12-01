package notifier

import (
	"bytes"
	"context"
	"encoding/json"
	"fmt"
	"log/slog"
	"net/http"
	"strings"
	"time"

	"stroymeb/backend/internal/model"
)

type Notifier interface {
	NotifyNewLead(ctx context.Context, lead model.Lead) error
}

type TelegramNotifier struct {
	botToken string
	chatID   string
	client   *http.Client
	logger   *slog.Logger
}

func NewTelegram(botToken, chatID string, logger *slog.Logger) *TelegramNotifier {
	return &TelegramNotifier{
		botToken: strings.TrimSpace(botToken),
		chatID:   strings.TrimSpace(chatID),
		client:   &http.Client{Timeout: 8 * time.Second},
		logger:   logger,
	}
}

func FormatLeadMessage(lead model.Lead) string {
	langBadge := "RU 🇷🇺"
	if lead.Locale == model.LocaleKK {
		langBadge = "KZ 🇰🇿"
	}

	var b strings.Builder
	fmt.Fprintf(&b, "🪑 Новая заявка #%d [%s]\n", lead.ID, langBadge)
	fmt.Fprintf(&b, "👤 Имя: %s\n", lead.Name)
	fmt.Fprintf(&b, "📞 Телефон: %s\n", lead.Phone)
	fmt.Fprintf(&b, "📍 Источник: %s\n", lead.Source)
	if lead.DistrictAlmaty != "" {
		fmt.Fprintf(&b, "🗺 Район Алматы: %s\n", lead.DistrictAlmaty)
	}
	if lead.EstimatedMinKZT != nil && lead.EstimatedMaxKZT != nil {
		fmt.Fprintf(&b, "💰 Расчёт: %d – %d ₸\n", *lead.EstimatedMinKZT, *lead.EstimatedMaxKZT)
	}
	if lead.Comment != "" {
		fmt.Fprintf(&b, "💬 Комментарий: %s\n", lead.Comment)
	}
	return b.String()
}

func (t *TelegramNotifier) NotifyNewLead(ctx context.Context, lead model.Lead) error {
	text := FormatLeadMessage(lead)

	if t.botToken == "" || t.chatID == "" {
		t.logger.Info("telegram mock notification (TELEGRAM_BOT_TOKEN not configured)",
			"lead_id", lead.ID,
			"locale", lead.Locale,
			"phone", lead.Phone,
			"message", text,
		)
		return nil
	}

	payload := map[string]string{
		"chat_id": t.chatID,
		"text":    text,
	}
	body, err := json.Marshal(payload)
	if err != nil {
		return fmt.Errorf("marshal telegram payload: %w", err)
	}

	url := fmt.Sprintf("https://api.telegram.org/bot%s/sendMessage", t.botToken)
	req, err := http.NewRequestWithContext(ctx, http.MethodPost, url, bytes.NewReader(body))
	if err != nil {
		return fmt.Errorf("create telegram request: %w", err)
	}
	req.Header.Set("Content-Type", "application/json")

	resp, err := t.client.Do(req)
	if err != nil {
		return fmt.Errorf("send telegram request: %w", err)
	}
	defer resp.Body.Close()

	if resp.StatusCode >= 300 {
		return fmt.Errorf("telegram api returned status %d", resp.StatusCode)
	}
	return nil
}
