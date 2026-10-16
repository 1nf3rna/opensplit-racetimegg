package app

import (
	"context"
	"encoding/json"
	"net/http"
	"net/http/httptest"
	"strings"
	"testing"
	"time"

	"github.com/coder/websocket"
)

func testWebsocketPair(t *testing.T) (*websocket.Conn, *websocket.Conn) {
	t.Helper()
	accepted := make(chan *websocket.Conn, 1)
	server := httptest.NewServer(http.HandlerFunc(func(w http.ResponseWriter, r *http.Request) {
		ws, err := websocket.Accept(w, r, nil)
		if err != nil {
			t.Errorf("accept websocket: %v", err)
			return
		}
		accepted <- ws
	}))
	t.Cleanup(server.Close)
	ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
	defer cancel()
	client, _, err := websocket.Dial(ctx, "ws"+strings.TrimPrefix(server.URL, "http"), nil)
	if err != nil {
		t.Fatal(err)
	}
	var peer *websocket.Conn
	select {
	case peer = <-accepted:
	case <-ctx.Done():
		t.Fatal("server did not accept websocket")
	}
	t.Cleanup(func() {
		client.CloseNow()
		peer.CloseNow()
	})
	return client, peer
}

func startTestRoutines(a *App, conn *RaceConnection) {
	conn.wg.Add(3)
	for _, routine := range []func(*RaceConnection){a.readRoutine, a.writeRoutine, a.pingRoutine} {
		go func(run func(*RaceConnection)) {
			defer conn.wg.Done()
			run(conn)
		}(routine)
	}
}

func closeTestConnection(t *testing.T, conn *RaceConnection) {
	t.Helper()
	done := make(chan struct{})
	go func() {
		conn.Close()
		close(done)
	}()
	select {
	case <-done:
	case <-time.After(3 * time.Second):
		t.Fatal("connection routines did not stop")
	}
}

func TestRemoteCloseStopsConnectionAndAllowsReconnect(t *testing.T) {
	for _, status := range []websocket.StatusCode{websocket.StatusNormalClosure, websocket.StatusPolicyViolation} {
		t.Run(status.String(), func(t *testing.T) {
			client, peer := testWebsocketPair(t)
			conn := NewRaceConnection(context.Background(), client)
			failures := make(chan error, 3)
			conn.onDisconnect = func(err error) { failures <- err }
			a := &App{raceConn: conn}
			startTestRoutines(a, conn)

			go peer.Close(status, "session ended")
			select {
			case err := <-failures:
				if websocket.CloseStatus(err) != status || !strings.Contains(err.Error(), "session ended") {
					t.Fatalf("disconnect lost server reason: %v", err)
				}
			case <-time.After(3 * time.Second):
				t.Fatal("remote close was not reported")
			}
			closeTestConnection(t, conn)
			if len(failures) != 0 {
				t.Fatal("disconnect reported more than once")
			}
			if err := a.SendText("offline", "offline-id"); err == nil {
				t.Fatal("disconnected connection accepted a chat message")
			}

			// A fresh connection can send data after the failed one has stopped.
			client, peer = testWebsocketPair(t)
			replacement := NewRaceConnection(context.Background(), client)
			a.raceConnMu.Lock()
			a.raceConn = replacement
			a.raceConnMu.Unlock()
			startTestRoutines(a, replacement)
			defer closeTestConnection(t, replacement)
			if err := a.SendText("back online", "new-id"); err != nil {
				t.Fatal(err)
			}
			ctx, cancel := context.WithTimeout(context.Background(), 3*time.Second)
			defer cancel()
			_, data, err := peer.Read(ctx)
			if err != nil {
				t.Fatal(err)
			}
			var message struct {
				Data struct{ Message string }
			}
			if err := json.Unmarshal(data, &message); err != nil || message.Data.Message != "back online" {
				t.Fatalf("unexpected reconnected message: %s (%v)", data, err)
			}
		})
	}
}

func TestWriteFailureStopsConnection(t *testing.T) {
	client, _ := testWebsocketPair(t)
	conn := NewRaceConnection(context.Background(), client)
	failures := make(chan error, 1)
	conn.onDisconnect = func(err error) { failures <- err }
	client.CloseNow()
	conn.writeCh <- []byte(`{"action":"message"}`)
	conn.wg.Add(1)
	go func() {
		defer conn.wg.Done()
		(&App{}).writeRoutine(conn)
	}()
	select {
	case err := <-failures:
		if !strings.Contains(err.Error(), "Send failed:") {
			t.Fatalf("unexpected write failure: %v", err)
		}
	case <-time.After(3 * time.Second):
		t.Fatal("write failure was not reported")
	}
	closeTestConnection(t, conn)
	if conn.ctx.Err() == nil {
		t.Fatal("write failure did not cancel connection")
	}
}

func TestIntentionalCloseDoesNotReportFailure(t *testing.T) {
	client, _ := testWebsocketPair(t)
	conn := NewRaceConnection(context.Background(), client)
	failures := make(chan error, 3)
	conn.onDisconnect = func(err error) { failures <- err }
	startTestRoutines(&App{raceConn: conn}, conn)
	closeTestConnection(t, conn)
	closeTestConnection(t, conn)
	if len(failures) != 0 {
		t.Fatal("intentional close reported a failure")
	}
}
