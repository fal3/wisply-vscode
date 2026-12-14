# Wisply for Mac compatibility, December 14, 2026

App Store Connect listed these consecutive Mac releases as ready for distribution. The feature check used the source stamped with each version and build. This comparison does not establish which executable a particular user has installed.

| Mac version | Build | What the extension can rely on |
| --- | --- | --- |
| 1.11.0 | `202610210220` | [Read-only connection](released-read-20261105.md). The live response lacks the recording-control field. Keep the one-minute polling fallback. |
| 1.11.2 | `202611100908` | First shipped version with `tail_words` and `agent_recording_control`. The status item can request a one-word tail. |
| 1.11.4 | `202611251334` | The Claude setup tool refuses to replace a stored key and can require the first key to be added in Settings. |
| 1.12.0 | `202611290552` | Retains that key protection. |

## What was checked

- Compared the live transcript request and response handling for the first two builds. The newer build accepts a one-word limit and emits a Boolean for both recording-control settings.
- Ran the 1.11.2 snapshot logic with a five-word synthetic transcript. A limit of one returned only “Friday”, kept a total word count of five and preserved both values of the flag. The idle case returned no words.
- Compared the stored-key refusal path and error code in 1.11.4 and 1.12.0 with the previous build. No Anthropic key was used.
- The extension detects the **presence** of the flag. `false` also identifies a server that supports bounded responses. See [the status tests](../../test/status.test.mjs).

## What still needs a Mac

This establishes the minimum for status polling. The source check used no microphone, production memo or installed historical binary. It did not exercise recording start, cancellation or an actual credential change. The [recording-control checks](../../PUBLISHING.md#recording-control-checks) remain separate from status polling and still block store packaging.
