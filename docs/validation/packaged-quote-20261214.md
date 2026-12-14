# Development VSIX on macOS, December 14, 2026

The editor CLI installed `wisply.wisply-dev` 0.1.0-dev in a fresh profile for each run. The installed extension activated with the packaged connector from [wisply-mcp 376d059](https://github.com/fal3/wisply-mcp/commit/376d0592282132697e96e01245547434866d6478). The development host's six existing checks passed in all three editors.

| Editor | Installed and activated | Inserted an attributed quote | One Undo restored the document | Requests observed |
| --- | --- | --- | --- | --- |
| VS Code 1.101.0 | Yes | Yes | Yes | One read |
| VS Code 1.150.0 | Yes | Yes | Yes | One read |
| Cursor 3.34.14 in the classic editor | Yes | Yes | Yes | One read |

Run `npm run check`, then set `VSCODE_PATH` to the editor executable and run `npm run test:packaged`. The host first checks activation from the installed VSIX. For the quote test it loads the same package with an in-memory token store. The bundled sidecar verifies a synthetic listener at a temporary port, then requests `get_live_transcript` with `tail_words: 80`. The document and profile are temporary.

A separate bundle test queues a start between two reads using a synthetic full-access token. The canceled start never reaches the listener. That test covers cancellation before delivery. After a command reaches Wisply, inspect the app directly.

These checks use no live meeting, microphone, user Keychain item or AI service. Recording on a released Mac build, cancellation inside the Mac app, live AI chat and remote editor windows remain separate checks. Keep the [recording release gate](../../PUBLISHING.md#recording-control-checks) closed until the live results are available.
