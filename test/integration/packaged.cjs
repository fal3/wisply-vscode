// Real editor commands, document edits, Undo and the installed VSIX's sidecar.
// The only token source in this activation is in memory. Refuse to spawn a
// sidecar unless both the synthetic token and the fixture's port are present.
const assert = require('node:assert/strict');
const { spawn } = require('node:child_process');
const { join, dirname } = require('node:path');
const { realpathSync } = require('node:fs');
const vscode = require('vscode');

async function run() {
  const { FAKE_TOKENS, createFakeContext, createFakeSecrets } = await import('../fixtures/fake-vscode.mjs');
  const ext = vscode.extensions.getExtension('wisply.wisply-dev');
  assert.ok(ext, 'the development VSIX was installed');
  const port = process.env.WISPLY_INTEGRATION_PORT;
  const profile = process.env.WISPLY_TEST_PROFILE;
  assert.equal(realpathSync(dirname(ext.extensionPath)), realpathSync(join(profile, 'extensions')));
  assert.equal(vscode.workspace.getConfiguration('wisply').get('port'), Number(port));
  assert.equal(vscode.workspace.getConfiguration('wisply').get('statusBar.enabled'), false);
  await ext.activate();
  const entry = require(join(ext.extensionPath, 'dist', 'extension.js'));
  if (typeof vscode.lm?.registerMcpServerDefinitionProvider === 'function' && typeof vscode.McpStdioServerDefinition === 'function') {
    assert.equal(entry.activeMode(), 'provider');
  } else {
    assert.ok(entry.activeMode());
  }
  console.log('ok 1 - activated the installed development VSIX');
  // Replace only this isolated test activation, without writing to the
  // editor's SecretStorage or querying a user Keychain.
  entry.deactivate();
  const context = createFakeContext({
    root: ext.extensionPath,
    secrets: createFakeSecrets({ 'wisply.mcpToken': FAKE_TOKENS.connector }),
    version: ext.packageJSON.version,
    state: { [entry.STATE_KEYS.welcomed]: true, [entry.STATE_KEYS.manualNotice]: true },
  });
  // Provider registration belongs to the installed extension tested above.
  // The harness only owns a quote command, editor and read-only sidecar.
  const active = entry.activateExtension({ ...vscode, lm: undefined, cursor: undefined }, context, {
    spawn(command, args, options) {
      if (options.env.WISPLY_MCP_TOKEN !== FAKE_TOKENS.connector || options.env.WISPLY_MCP_PORT !== port ||
          !args.includes('--read-only')) throw new Error('Unexpected sidecar configuration');
      return spawn(command, args, options);
    },
  });
  try {
    const doc = await vscode.workspace.openTextDocument(join(profile, 'quote.md'));
    const editor = await vscode.window.showTextDocument(doc, { preview: false });
    const before = doc.getText();
    const end = doc.positionAt(before.length);
    editor.selection = new vscode.Selection(end, end);
    await vscode.commands.executeCommand('wisply.insertQuote');
    assert.match(doc.getText(), /> The pricing draft is due Friday/);
    assert.match(doc.getText(), /Wisply recording \(quoted speech\)/);
    assert.ok(!doc.getText().includes(FAKE_TOKENS.connector));
    console.log('ok 2 - inserted attributed speech through the bundled read-only sidecar');
    await vscode.commands.executeCommand('undo');
    assert.equal(doc.getText(), before);
    console.log('ok 3 - Undo restored the entire document');
    await vscode.commands.executeCommand('workbench.action.closeActiveEditor');
  } finally {
    active.dispose();
  }
}

module.exports = { run };
