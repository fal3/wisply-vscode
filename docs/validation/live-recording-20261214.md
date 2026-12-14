# Recording control on Wisply for Mac, December 14, 2026

The [recording checklist](../../PUBLISHING.md#recording-control-checks) passed on the signed Mac App Store build **1.12.0 (202611290552)**. The test used VS Code 1.150.0 on Apple silicon and the development VSIX from [7aff2f4](https://github.com/fal3/wisply-vscode/commit/7aff2f47cfc15c7cb9ac0b300a3ccfdd03bd413d). The owner approved cancellation and a single microphone-only recording limited to five seconds.

## Observations

| Check | Result |
| --- | --- |
| Listener | The signed app owned the loopback port. A second bind failed with the address in use. The first status probe timed out. A fresh identity challenge and the repeated status command succeeded. |
| Recording disabled | The connector exposed four read tools. Start and stop both returned scope errors. The separate recording-only credential exposed three tools and refused a transcript read. Both credentials passed the app identity check. |
| Queued cancellation | The client submitted a start and `notifications/cancelled` together. The following ping completed in 1 ms. There was no start reply, including late replies. All 34 observations over 31.324 seconds were idle. The Game Bar still offered Record. |
| In-app cancellation | On the first start sent to the app, the tester pressed **Cancel pending recording** in the Game Bar. The request finished with a tool error in 1.566 seconds, within the 30-second call timeout. The Game Bar and live status remained idle. No new recording file appeared in the following 52 seconds. |
| Start and stop | The next start succeeded in 0.941 seconds. A separate, already initialized connection sent stop 1.850 seconds after dispatch. The response confirmed the same memo was saved, with 1.171 seconds reported by the app. Exactly one new audio file appeared. Its audio metadata reported 0.90 seconds. |
| Status item | The installed extension showed idle, recording with the warning color, then idle. The live tool and the app's Recording menu also confirmed idle after stop. |
| Cleanup | Restored the original capture mode, sync setting and both MCP switches. Verified the settings after relaunch, then confirmed the app was closed and the port was free. |

## Scope of the evidence

The test activated the installed extension in an isolated profile with a temporary setup state and the editor's actual status bar item. Its read-only helper requested a one-word tail. The harness kept focus active and capped the status timer at 350 ms so the short recording was observable. Production timing stays at 30 seconds when idle and 10 seconds when recording on this build. A short recording can start and stop between ordinary polls.

Control requests went through the packaged stdio connector with a separate, temporary recording-only credential. This exercised the connector without giving a chat session full access or storing the credential in the editor. The extension still rejects a recording-only token for its own memo features. No AI chat, remote window, earlier binary or store installation was tested in this run.

An MCP cancellation can prevent a queued start. A request already sent to the app needs a direct check in Wisply. During preparation use **Cancel pending recording**. If recording has begun, stop it in the app. A timeout alone cannot establish the outcome.

No audio, memo identifiers, transcript text or credentials are included here.

| Tested file | SHA-256 |
| --- | --- |
| Development VSIX | `6f5ecd2669d4cfe7bb904529cd7016d57bff2c34bb2d03f7434ea754ead63034` |
| `dist/extension.js` | `c35e8b070682607e2383bc1443652366a816ed760cb8a5adab5b617aaa84e551` |
| `server/wisply-mcp.mjs` | `b394b8f088dca6e3d7d13c7b65f14f3dbe950bdf0ca8f73827167cf5817db580` |
