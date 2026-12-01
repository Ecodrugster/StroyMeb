package storage

import (
	"bytes"
	"context"
	"crypto/rand"
	"encoding/hex"
	"errors"
	"fmt"
	"io"
	"net/http"
	"os"
	"path/filepath"
	"strings"
	"time"

	"github.com/minio/minio-go/v7"
	"github.com/minio/minio-go/v7/pkg/credentials"
)

const MaxUploadSizeBytes = 5 << 20 // 5 MB

var (
	ErrUnsupportedMediaType = errors.New("only JPEG, PNG, and WebP images are allowed")
	ErrFileTooLarge         = errors.New("file exceeds 5 MB limit")
)

type Uploader interface {
	UploadImage(ctx context.Context, data []byte) (string, error)
}

func ValidateImage(data []byte) (contentType string, ext string, err error) {
	if len(data) == 0 {
		return "", "", ErrUnsupportedMediaType
	}
	if len(data) > MaxUploadSizeBytes {
		return "", "", ErrFileTooLarge
	}
	ct := http.DetectContentType(data)
	switch ct {
	case "image/jpeg":
		return ct, ".jpg", nil
	case "image/png":
		return ct, ".png", nil
	case "image/webp":
		return ct, ".webp", nil
	default:
		return "", "", ErrUnsupportedMediaType
	}
}

func randomFilename(ext string) string {
	b := make([]byte, 12)
	_, _ = rand.Read(b)
	return fmt.Sprintf("%s-%s%s", time.Now().UTC().Format("20060102"), hex.EncodeToString(b), ext)
}

// S3Uploader stores uploaded images in S3/MinIO.
type S3Uploader struct {
	client    *minio.Client
	bucket    string
	publicURL string
}

func NewS3Uploader(endpoint, accessKey, secretKey, bucket, publicURL string, useSSL bool) (*S3Uploader, error) {
	client, err := minio.New(endpoint, &minio.Options{
		Creds:  credentials.NewStaticV4(accessKey, secretKey, ""),
		Secure: useSSL,
	})
	if err != nil {
		return nil, fmt.Errorf("init minio client: %w", err)
	}
	return &S3Uploader{
		client:    client,
		bucket:    bucket,
		publicURL: strings.TrimRight(publicURL, "/"),
	}, nil
}

func (u *S3Uploader) UploadImage(ctx context.Context, data []byte) (string, error) {
	ct, ext, err := ValidateImage(data)
	if err != nil {
		return "", err
	}

	exists, err := u.client.BucketExists(ctx, u.bucket)
	if err != nil {
		return "", fmt.Errorf("check s3 bucket: %w", err)
	}
	if !exists {
		if err := u.client.MakeBucket(ctx, u.bucket, minio.MakeBucketOptions{}); err != nil {
			return "", fmt.Errorf("create s3 bucket: %w", err)
		}
	}

	objectName := "projects/" + randomFilename(ext)
	_, err = u.client.PutObject(ctx, u.bucket, objectName, bytes.NewReader(data), int64(len(data)), minio.PutObjectOptions{
		ContentType: ct,
	})
	if err != nil {
		return "", fmt.Errorf("put s3 object: %w", err)
	}

	return fmt.Sprintf("%s/%s/%s", u.publicURL, u.bucket, objectName), nil
}

// LocalUploader stores uploaded images on local disk (dev fallback when S3_ENDPOINT is empty).
type LocalUploader struct {
	dir       string
	publicURL string
}

func NewLocalUploader(dir, publicURL string) (*LocalUploader, error) {
	if err := os.MkdirAll(dir, 0o755); err != nil {
		return nil, fmt.Errorf("create upload dir: %w", err)
	}
	return &LocalUploader{
		dir:       dir,
		publicURL: strings.TrimRight(publicURL, "/"),
	}, nil
}

func (u *LocalUploader) UploadImage(_ context.Context, data []byte) (string, error) {
	_, ext, err := ValidateImage(data)
	if err != nil {
		return "", err
	}
	name := randomFilename(ext)
	targetPath := filepath.Join(u.dir, name)
	if err := os.WriteFile(targetPath, data, 0o644); err != nil {
		return "", fmt.Errorf("write local file: %w", err)
	}
	if u.publicURL != "" {
		return fmt.Sprintf("%s/uploads/%s", u.publicURL, name), nil
	}
	return "/uploads/" + name, nil
}

func ReadLimited(r io.Reader, maxBytes int64) ([]byte, error) {
	limited := io.LimitReader(r, maxBytes+1)
	data, err := io.ReadAll(limited)
	if err != nil {
		return nil, err
	}
	if int64(len(data)) > maxBytes {
		return nil, ErrFileTooLarge
	}
	return data, nil
}
