# README

## About

This is the official Wails React-TS template.

You can configure the project by editing `wails.json`. More information about the project settings can be found
here: https://wails.io/docs/reference/project-config

## Live Development

To run in live development mode, run `wails dev` in the project directory. This will run a Vite development
server that will provide very fast hot reload of your frontend changes. If you want to develop in a browser
and have access to your Go methods, there is also a dev server that runs on http://localhost:34115. Connect
to this in your browser, and you can call your Go code from devtools.

## Building

To build a redistributable, production mode package, use `wails build`.

To disable debug logging at build time, run:

```sh
task build DEBUG_LOGGING=false
```

This compiles out Go debug logging, including modules that explicitly select the
debug level and the `DEBUG=1` environment setting. Info, warning, error, and fatal
logs still work. The same option is supported by `task dev` and applies to frontend
debug logging as well. Omitting the option keeps the existing logging behavior.

For a direct Wails build, use `wails build -tags nodebug` (add any required platform
tags to the same comma-separated list). Production frontend builds already disable
debug logging. For frontend development alone, set `VITE_DISABLE_DEBUG_LOGGING=true`
when starting Vite.
