package encryption

import (
	"bytes"
	"encoding/base64"
	"strings"
	"testing"

	"github.com/stretchr/testify/assert"
	"github.com/stretchr/testify/require"
)

func testKey(t *testing.T) string {
	t.Helper()
	return base64.StdEncoding.EncodeToString(bytes.Repeat([]byte{0x2a}, KeySize))
}

func TestEncryptDecryptRoundTrip(t *testing.T) {
	c, err := New(testKey(t))
	require.NoError(t, err)

	first, err := c.Encrypt("access-sandbox-token")
	require.NoError(t, err)
	second, err := c.Encrypt("access-sandbox-token")
	require.NoError(t, err)

	assert.True(t, IsEncrypted(first))
	assert.True(t, strings.HasPrefix(first, VersionedPrefix))
	assert.NotEqual(t, first, second, "each encryption must use a fresh nonce")
	assert.NotContains(t, first, "access-sandbox-token")

	plain, err := c.Decrypt(first)
	require.NoError(t, err)
	assert.Equal(t, "access-sandbox-token", plain)
}

func TestEncryptRejectsMissingOrWrongKey(t *testing.T) {
	_, err := New("")
	assert.Error(t, err)

	_, err = New("not-base64")
	assert.Error(t, err)

	_, err = New(base64.StdEncoding.EncodeToString(bytes.Repeat([]byte{1}, KeySize-1)))
	assert.Error(t, err)
}

func TestDecryptRejectsPlaintextAndTampering(t *testing.T) {
	c, err := New(testKey(t))
	require.NoError(t, err)

	_, err = c.Decrypt("access-sandbox-plaintext")
	assert.Error(t, err)

	sealed, err := c.Encrypt("token")
	require.NoError(t, err)
	tampered := sealed[:len(sealed)-4] + "AAAA"
	_, err = c.Decrypt(tampered)
	assert.Error(t, err)

	other, err := New(base64.StdEncoding.EncodeToString(bytes.Repeat([]byte{0x7f}, KeySize)))
	require.NoError(t, err)
	_, err = other.Decrypt(sealed)
	assert.Error(t, err, "a different key must not decrypt")
}

func TestNilCipherReturnsError(t *testing.T) {
	var c *Cipher
	_, err := c.Encrypt("token")
	assert.Error(t, err)
	_, err = c.Decrypt(VersionedPrefix + "AAAA")
	assert.Error(t, err)
}
