package app

import (
	"encoding/json"
	"testing"

	"opensplit-racetimegg/racetime"
)

func TestComment(t *testing.T) {
	a := &App{}
	if err := a.Comment("Good race!"); err == nil {
		t.Fatal("expected an error when disconnected")
	}

	conn := NewRaceConnection(t.Context(), nil)
	a.raceConn = conn
	if err := a.Comment("   "); err == nil || len(conn.writeCh) != 0 {
		t.Fatal("empty comment should be rejected without sending")
	}

	if err := a.Comment("  Good race!  "); err != nil {
		t.Fatal(err)
	}
	select {
	case data := <-conn.writeCh:
		var msg racetime.MessageDataEnvelope
		if err := json.Unmarshal(data, &msg); err != nil {
			t.Fatal(err)
		}
		if msg.Action != "message" || msg.Data.Message != ".comment Good race!" || msg.Data.GUID == "" {
			t.Fatalf("unexpected comment message: %s", data)
		}
	default:
		t.Fatal("no comment queued")
	}
}
