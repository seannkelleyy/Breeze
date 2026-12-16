// Package encryption encrypts sensitive values at rest with AES-256-GCM.
package encryption

import (
	"crypto/aes"
	"crypto/cipher"
	"crypto/rand"
	"encoding/base64"
	"errors"
	"fmt"
	"io"
	"strings"
)

// VersionedPrefix identifies ciphertexts produced by this package. It allows
// future key rotation or format changes to be detected per value.
const VersionedPrefix = "enc:v1:"

// KeySize is the required decoded key length for AES-256.
const KeySize = 32

// Cipher encrypts and authenticates strings with AES-256-GCM.
type Cipher struct {
	aead cipher.AEAD
}

// New builds a Cipher from a base64-encoded 32-byte key.
func New(base64Key string) (*Cipher, error) {
	key, err := base64.StdEncoding.DecodeString(strings.TrimSpace(base64Key))
	if err != nil {
		return nil, fmt.Errorf("decode encryption key: %w", err)
	}
	if len(key) != KeySize {
		return nil, fmt.Errorf("encryption key must decode to %d bytes, got %d", KeySize, len(key))
	}
	block, err := aes.NewCipher(key)
	if err != nil {
		return nil, fmt.Errorf("init AES cipher: %w", err)
	}
	aead, err := cipher.NewGCM(block)
	if err != nil {
		return nil, fmt.Errorf("init AES-GCM: %w", err)
	}
	return &Cipher{aead: aead}, nil
}

// Encrypt seals plaintext with a random nonce and returns a versioned,
// base64-encoded ciphertext: enc:v1:<base64(nonce||ciphertext)>.
func (c *Cipher) Encrypt(plaintext string) (string, error) {
	if c == nil || c.aead == nil {
		return "", errors.New("encryption cipher is not configured")
	}
	nonce := make([]byte, c.aead.NonceSize())
	if _, err := io.ReadFull(rand.Reader, nonce); err != nil {
		return "", fmt.Errorf("generate nonce: %w", err)
	}
	sealed := c.aead.Seal(nonce, nonce, []byte(plaintext), nil)
	return VersionedPrefix + base64.StdEncoding.EncodeToString(sealed), nil
}

// Decrypt opens a value produced by Encrypt. Values without the versioned
// prefix or with invalid authentication are rejected.
func (c *Cipher) Decrypt(stored string) (string, error) {
	if c == nil || c.aead == nil {
		return "", errors.New("encryption cipher is not configured")
	}
	if !IsEncrypted(stored) {
		return "", errors.New("value is not encrypted with the current format")
	}
	raw, err := base64.StdEncoding.DecodeString(strings.TrimPrefix(stored, VersionedPrefix))
	if err != nil {
		return "", fmt.Errorf("decode ciphertext: %w", err)
	}
	nonceSize := c.aead.NonceSize()
	if len(raw) < nonceSize {
		return "", errors.New("ciphertext is too short")
	}
	nonce, sealed := raw[:nonceSize], raw[nonceSize:]
	plaintext, err := c.aead.Open(nil, nonce, sealed, nil)
	if err != nil {
		return "", fmt.Errorf("decrypt value: %w", err)
	}
	return string(plaintext), nil
}

// IsEncrypted reports whether stored carries the versioned ciphertext prefix.
func IsEncrypted(stored string) bool {
	return strings.HasPrefix(stored, VersionedPrefix)
}
