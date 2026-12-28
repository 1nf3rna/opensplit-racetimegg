package main

import (
	"embed"
	"log"

	"opensplit-racetimegg/app"
	"opensplit-racetimegg/logger"

	"github.com/wailsapp/wails/v3/pkg/application"
)

//go:embed all:frontend/dist
var assets embed.FS

var mainLog = logger.Module("main")

func main() {
	logger.Init()

	client, err := app.New()
	if err != nil {
		log.Fatalf("failed to initialize app: %v", err)
	}

	desktop := application.New(application.Options{
		Name:     "opensplit-racetimegg",
		Services: []application.Service{application.NewService(client)},
		Assets: application.AssetOptions{
			Handler: application.AssetFileServerFS(assets),
		},
		Mac: application.MacOptions{
			ApplicationShouldTerminateAfterLastWindowClosed: true,
		},
	})

	desktop.Window.NewWithOptions(application.WebviewWindowOptions{
		Title:            "opensplit-racetimegg",
		URL:              "/",
		Width:            1024,
		Height:           768,
		MinWidth:         900,
		MinHeight:        580,
		BackgroundColour: application.NewRGB(27, 38, 54),
	})

	if err := desktop.Run(); err != nil {
		mainLog.Error("Wails failed: %v", err)
	}
}
