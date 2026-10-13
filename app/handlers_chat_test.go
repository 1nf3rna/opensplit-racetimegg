package app

import (
	"encoding/json"
	"opensplit-racetimegg/racetime"
	"reflect"
	"testing"
)

func TestChatOrderAfterHistoryRefresh(t *testing.T) {
	// Racetime returns these older pinned bot messages at the end of history.
	const historyJSON = `{"messages":[
		{"id":"opened","posted_at":"2026-10-13T16:00:21.864753Z","is_system":true},
		{"id":"restream-notice","posted_at":"2026-10-13T16:00:22.332430Z","is_bot":true},
		{"id":"signup","posted_at":"2026-10-13T16:00:22.407360Z","is_bot":true},
		{"id":"glhf","posted_at":"2026-10-13T16:57:18.029495Z"},
		{"id":"started","posted_at":"2026-10-13T17:00:17.218606Z","is_system":true},
		{"id":"welcome","posted_at":"2026-10-13T16:00:22.369024Z","is_bot":true,"is_pinned":true},
		{"id":"restream","posted_at":"2026-10-13T16:00:22.488834Z","is_bot":true,"is_pinned":true}
	]}`
	var history racetime.ChatHistory
	if err := json.Unmarshal([]byte(historyJSON), &history); err != nil {
		t.Fatal(err)
	}

	want := []string{"opened", "restream-notice", "welcome", "signup", "restream", "glhf", "started"}
	messages := append([]racetime.ChatMessage(nil), history.Messages...)
	sortChatMessages(messages)
	assertChatIDs(t, messages, want)
	if !messages[2].IsPinned || !messages[4].IsPinned {
		t.Fatal("sorting cleared pinned flags")
	}

	var finish racetime.ChatMessage
	if err := json.Unmarshal([]byte(`{"id":"finished","posted_at":"2026-10-13T18:44:44.282869Z","is_system":true}`), &finish); err != nil {
		t.Fatal(err)
	}
	want = append(want, "finished")

	// A live system message is followed by a history refresh with pins last again.
	messages = append(messages, finish)
	sortChatMessages(messages)
	assertChatIDs(t, messages, want)
	messages = append(append([]racetime.ChatMessage(nil), history.Messages[:5]...), finish)
	messages = append(messages, history.Messages[5:]...)
	sortChatMessages(messages)
	assertChatIDs(t, messages, want)
}

func TestChatOrderForLateMessagesAndEqualTimestamps(t *testing.T) {
	var messages []racetime.ChatMessage
	if err := json.Unmarshal([]byte(`[
		{"id":"first","posted_at":"2026-10-13T17:00:00Z"},
		{"id":"second","posted_at":"2026-10-13T17:00:00Z","is_system":true},
		{"id":"late-bot","posted_at":"2026-10-13T12:59:59.999999-04:00","is_bot":true},
		{"id":"third","posted_at":"2026-10-13T17:00:00Z","is_dm":true}
	]`), &messages); err != nil {
		t.Fatal(err)
	}

	sortChatMessages(messages)
	assertChatIDs(t, messages, []string{"late-bot", "first", "second", "third"})
}

func assertChatIDs(t *testing.T, messages []racetime.ChatMessage, want []string) {
	t.Helper()
	ids := make([]string, len(messages))
	for i, message := range messages {
		ids[i] = message.ID
	}
	if !reflect.DeepEqual(ids, want) {
		t.Fatalf("chat order = %v, want %v", ids, want)
	}
}
