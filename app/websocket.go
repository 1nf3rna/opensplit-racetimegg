package app

import (
	"context"
	"encoding/json"
	"errors"
	"fmt"
	"opensplit-racetimegg/racetime"
	"strings"
	"time"

	"github.com/coder/websocket"
	"github.com/wailsapp/wails/v3/pkg/application"
)

func (a *App) websocketURL(raceURL string) (string, error) {
	parts := strings.Split(strings.Trim(raceURL, "/"), "/")
	if len(parts) != 2 || parts[0] == "" || parts[1] == "" {
		return "", errors.New("invalid race URL")
	}
	if a.Token == nil || a.Token.AccessToken == "" {
		return "", errors.New("please log in to racetime.gg again")
	}

	return fmt.Sprintf(
		"%s/ws/o/race/%s?token=%s",
		racetime.SocketURL,
		parts[1],
		a.Token.AccessToken,
	), nil
}

// open websocket connection and start goroutines
func (a *App) ConnectRace(raceURL string) error {
	a.raceLifecycleMu.Lock()
	defer a.raceLifecycleMu.Unlock()
	a.closeRaceConnection()

	// should probably do this with authorization header as shown here:
	// https://github.com/racetimeGG/racetime-app/wiki/Category-bots
	url, err := a.websocketURL(raceURL)
	if err != nil {
		a.emitRaceConnection(false, err.Error())
		return err
	}

	log.Info("connecting websocket for race: %s", raceURL)

	ctx, cancel := context.WithTimeout(a.ctx, 15*time.Second)
	defer cancel()
	_, accessToken, _ := strings.Cut(url, "?token=")
	ws, _, err := websocket.Dial(ctx, url, nil)
	if err != nil {
		// Dial errors may include the URL, which contains the access token.
		err = errors.New(strings.ReplaceAll(err.Error(), accessToken, "[redacted]"))
		a.emitRaceConnection(false, "Could not connect: "+err.Error())
		return err
	}

	ws.SetReadLimit(8 * 1024 * 1024)

	conn := NewRaceConnection(a.ctx, ws)
	conn.onDisconnect = func(err error) {
		a.raceConnMu.Lock()
		defer a.raceConnMu.Unlock()
		if a.raceConn != conn {
			return
		}
		log.Error("racetime.gg disconnected: %v", err)
		a.emitRaceConnection(false, err.Error())
	}

	// Preserve race data on reconnect, including the previous status used to
	// detect timer transitions. Fresh race data and chat history arrive over ws.
	if a.currentRaceURL != raceURL {
		a.CurrentRace = racetime.RaceInfo{}
		a.canJoin = false
		application.Get().Event.Emit("raceStateUpdated", a.CurrentRace)
		application.Get().Event.Emit("chatUpdated", []racetime.ChatMessage{})
		application.Get().Event.Emit("raceActionsUpdated", racetime.RaceActions{})
	}
	a.currentRaceURL = raceURL

	a.raceConnMu.Lock()
	a.raceConn = conn
	a.emitRaceConnection(true, "")
	a.raceConnMu.Unlock()

	conn.wg.Add(3)

	go func() {
		defer conn.wg.Done()
		a.readRoutine(conn)
	}()

	go func() {
		defer conn.wg.Done()
		a.writeRoutine(conn)
	}()

	go func() {
		defer conn.wg.Done()
		a.pingRoutine(conn)
	}()

	return nil
}

func (a *App) DisconnectRace() error {
	a.raceLifecycleMu.Lock()
	defer a.raceLifecycleMu.Unlock()
	a.closeRaceConnection()
	a.emitRaceConnection(false, "")

	a.CurrentRace = racetime.RaceInfo{}
	a.currentRaceURL = ""
	a.canJoin = false

	application.Get().Event.Emit("raceStateUpdated", a.CurrentRace)
	application.Get().Event.Emit("chatUpdated", []racetime.ChatMessage{})
	application.Get().Event.Emit("raceActionsUpdated", racetime.RaceActions{})

	return nil
}

func (a *App) closeRaceConnection() {
	a.raceConnMu.Lock()
	conn := a.raceConn
	a.raceConn = nil
	a.raceConnMu.Unlock()
	if conn != nil {
		log.Info("disconnecting websocket")
		conn.Close()
	}
}

func (a *App) emitRaceConnection(connected bool, reason string) {
	application.Get().Event.Emit("racetime:connection", struct {
		Connected bool   `json:"connected"`
		Reason    string `json:"reason"`
	}{connected, reason})
}

func (a *App) sendAction(action string) {
	a.SendText(action, a.generateGUID())
}

// Convert data to be sent to json before sending
func (a *App) Send(v any) error {
	a.raceConnMu.Lock()
	conn := a.raceConn
	a.raceConnMu.Unlock()
	if conn == nil || conn.ctx.Err() != nil {
		return errors.New("not connected")
	}

	data, err := json.Marshal(v)
	if err != nil {
		return err
	}

	log.Debug("sending websocket message: %s", string(data))

	select {
	case conn.writeCh <- data:
		return nil

	case <-conn.ctx.Done():
		return errors.New("connection closed")
	}
}

// message writing routine
func (a *App) writeRoutine(conn *RaceConnection) {
	for {
		select {

		case msg := <-conn.writeCh:
			log.Debug("ws write: %s", string(msg))

			ctx, cancel := context.WithTimeout(conn.ctx, 5*time.Second)

			err := conn.ws.Write(
				ctx,
				websocket.MessageText,
				msg,
			)

			cancel()

			if err != nil {
				conn.stop(fmt.Errorf("Send failed: %w", err))
				return
			}

		case <-conn.ctx.Done():
			return
		}
	}
}

// message recieve and routing routine
func (a *App) readRoutine(conn *RaceConnection) {
	for {
		_, data, err := conn.ws.Read(conn.ctx)

		if err != nil {
			conn.stop(fmt.Errorf("Receive failed: %w", err))
			return
		}

		var base racetime.BaseMessage

		err = json.Unmarshal(data, &base)
		if err != nil {
			log.Error("invalid json:", err)
			continue
		}

		log.Debug("ws read raw: %s", string(data))
		log.Debug("ws message type: %s", base.Type)

		handler, ok := a.handlers[base.Type]
		if !ok {
			log.Warn("unknown websocket message type: %s", base.Type)
			continue
		}

		a.raceConnMu.Lock()
		current := conn == a.raceConn && conn.ctx.Err() == nil
		a.raceConnMu.Unlock()
		if !current {
			return
		}

		handler(data)
	}
}

// keep alive goroutine
func (a *App) pingRoutine(conn *RaceConnection) {
	ticker := time.NewTicker(10 * time.Second)
	defer ticker.Stop()

	for {
		select {
		case <-ticker.C:
			// Timeout for ping response
			ctx, cancel := context.WithTimeout(conn.ctx, 5*time.Second)

			err := conn.ws.Ping(ctx)

			cancel()

			if err != nil {
				conn.stop(fmt.Errorf("Heartbeat failed: %w", err))
				return
			}

			log.Info("ping sent")
		case <-conn.ctx.Done():
			return
		}
	}
}

func (a *App) SendText(text string, GUID string) error {
	log.Debug("SendText called")

	return a.Send(racetime.MessageDataEnvelope{
		Action: "message",
		Data: racetime.MessageData{
			Message: text,
			Pinned:  false,
			GUID:    GUID,
		},
	})
}
