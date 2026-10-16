package app

import (
	"context"
	"sync"

	"github.com/coder/websocket"
)

type RaceConnection struct {
	ws *websocket.Conn

	ctx    context.Context
	cancel context.CancelFunc

	writeCh chan []byte

	once         sync.Once
	wg           sync.WaitGroup
	onDisconnect func(error)
}

func NewRaceConnection(parent context.Context, ws *websocket.Conn) *RaceConnection {
	ctx, cancel := context.WithCancel(parent)

	return &RaceConnection{
		ws: ws,

		ctx:    ctx,
		cancel: cancel,

		writeCh: make(chan []byte, 64),
	}
}

func (c *RaceConnection) Close() {
	c.stop(nil)
	c.wg.Wait()
}

// stop can be called by a connection goroutine without waiting for itself.
// The first failure cancels all three routines and reports its original cause.
func (c *RaceConnection) stop(err error) {
	c.once.Do(func() {
		c.cancel()
		_ = c.ws.CloseNow()
		if err != nil && c.onDisconnect != nil {
			c.onDisconnect(err)
		}
	})
}
