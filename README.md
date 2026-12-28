# OpenSplit-RacetimeGG

This desktop client uses Wails 3.2.0, Go, React, and TypeScript.

## Setup

Install Go 1.26.8 or newer, Node.js with npm, and Go Task. Install the matching Wails CLI once.

```sh
go install github.com/wailsapp/wails/v3/cmd/wails3@v3.2.0
```

Task looks for `wails3` on your PATH and then in the Go installation directory
(`GOBIN`, which defaults to `GOPATH/bin`). No shell configuration is required.

## Development

Run `task dev` from the project root to launch the desktop window with
Vite live reload. The watcher configuration lives in `build/config.yml`.

Both development and production builds install frontend dependencies and
generate TypeScript bindings in `frontend/bindings`. Run `task bindings`
to regenerate them separately after changing the Go service.

Run `task test` for the Go tests.

## Production build

Run `task build` to write the executable to `build/bin/`.
To compile out Go debug logging, run

```sh
task build DEBUG_LOGGING=false
```

This disables debug logging even for modules that explicitly select the debug
level or when `DEBUG=1` is set. Info, warning, error, and fatal logs still work.
The same option applies to Go and frontend logging during development.
Production frontend builds always disable debug logging.
