package securestore

import (
	"errors"
	"os"
	"path/filepath"
	"testing"

	"golang.org/x/oauth2"
)

func TestDefaultTokenPath(t *testing.T) {
	home := t.TempDir()
	t.Setenv("HOME", home)
	t.Setenv("XDG_CONFIG_HOME", "")

	path, err := DefaultTokenPath()
	if err != nil {
		t.Fatal(err)
	}
	if want := filepath.Join(home, ".config", "OpenSplit", "RTGG", "token.enc"); path != want {
		t.Fatalf("got %q, want %q", path, want)
	}

	config := t.TempDir()
	t.Setenv("XDG_CONFIG_HOME", config)
	path, err = DefaultTokenPath()
	if err != nil {
		t.Fatal(err)
	}
	if want := filepath.Join(config, "OpenSplit", "RTGG", "token.enc"); path != want {
		t.Fatalf("got %q, want %q", path, want)
	}

	key := KeyFromEnv("test")
	for _, access := range []string{"initial", "refreshed"} {
		if err := SaveToken(path, oauth2.Token{AccessToken: access}, key); err != nil {
			t.Fatal(err)
		}
		token, err := LoadToken(path, key)
		if err != nil {
			t.Fatal(err)
		}
		if token.AccessToken != access {
			t.Fatal("saved token did not round-trip")
		}
	}
	if err := DeleteToken(path); err != nil {
		t.Fatal(err)
	}
	if _, err := os.Stat(path); !errors.Is(err, os.ErrNotExist) {
		t.Fatalf("expected token file to be gone, got %v", err)
	}
}
