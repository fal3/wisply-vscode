// Mac-only, using an already installed test runtime. A disposable profile
// is required for both CLI installation and the editor test process.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runTests } from '@vscode/test-electron';
import { ROOT, userSettings } from './run.mjs';
import { startFakeWisply, wisplyResult } from '../fixtures/fake-wisply.mjs';

async function main() {
  const executable = process.env.VSCODE_PATH;
  if (process.platform !== 'darwin' || !executable) throw new Error('Set VSCODE_PATH to the Mac editor executable.');
  const cursor = basename(executable).toLowerCase().startsWith('cursor');
  const cli = join(dirname(executable), '../Resources/app/bin', cursor ? 'cursor' : 'code');
  const profile = mkdtempSync(join(tmpdir(), 'wisply-package-'));
  const cleanups = [];
  try {
    const fake = await startFakeWisply({ after: fn => cleanups.push(fn) }, {
      tools: {
        get_live_transcript: () => wisplyResult({
          state: 'recording', duration_seconds: 5, transcript: 'The pricing draft is due Friday.',
          word_count: 6, speaker_count: 1, agent_recording_control: false,
        }),
      },
    });
    const user = join(profile, 'data');
    const extensions = join(profile, 'extensions');
    const harness = join(profile, 'harness');
    mkdirSync(join(user, 'User'), { recursive: true });
    mkdirSync(extensions);
    mkdirSync(harness);
    writeFileSync(join(user, 'User', 'settings.json'), JSON.stringify(userSettings(fake.port)));
    writeFileSync(join(profile, 'quote.md'), '# Synthetic meeting\n\n');
    // The host's development extension is an empty test harness. Wisply
    // itself must load from the installed package in the temporary profile.
    writeFileSync(join(harness, 'package.json'), JSON.stringify({
      name: 'wisply-test-host', publisher: 'test', version: '0.0.1', engines: { vscode: '^1.101.0' },
    }));
    const args = ['--user-data-dir=' + user, '--extensions-dir=' + extensions];
    // An integrated terminal can inherit an IPC shortcut to the user's own
    // editor. Always run the installer against this test profile directly.
    const env = { ...process.env };
    delete env.VSCODE_IPC_HOOK_CLI;
    delete env.VSCODE_PORTABLE;
    execFileSync(cli, [...args, '--install-extension', join(ROOT, 'wisply-dev.vsix')], {
      env, cwd: profile, timeout: 60000, stdio: 'inherit',
    });
    await runTests({
      vscodeExecutablePath: executable,
      extensionDevelopmentPath: harness,
      extensionTestsPath: join(ROOT, 'test/integration/packaged.cjs'),
      extensionTestsEnv: { WISPLY_INTEGRATION_PORT: String(fake.port), WISPLY_TEST_PROFILE: profile },
      launchArgs: [...(cursor ? ['--classic'] : []), ...args],
    });
    assert.deepEqual(fake.seen.calls.map(c => c.message.params), [{ name: 'get_live_transcript', arguments: { tail_words: 80 } }]);
    assert.ok(fake.seen.challenges.every(c => c.authorization === undefined));
    console.log('ok 4 - one read, no recording control or extra requests');
  } finally {
    for (const cleanup of cleanups.reverse()) await cleanup();
    rmSync(profile, { recursive: true, force: true });
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  main().catch(error => {
    process.stderr.write(String(error.stack || error) + '\n');
    process.exitCode = 1;
  });
}
