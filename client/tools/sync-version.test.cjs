const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

test('client metadata is synchronized and invalid/missing CI metadata fails', () => {
    const directory = fs.mkdtempSync(path.join(os.tmpdir(), 'townsquare-client-version-'));
    try {
        const client = path.join(directory, 'townsquare-client');
        fs.mkdirSync(path.join(client, 'tools'), { recursive: true });
        fs.copyFileSync(path.join(__dirname, 'sync-version.js'), path.join(client, 'tools/sync-version.js'));
        const source = path.join(directory, 'release.json');
        const run = () => spawnSync(process.execPath, [path.join(client, 'tools/sync-version.js')], {
            env: { ...process.env, CI: 'true', TOWNSQUARE_VERSION_FILE: source }, encoding: 'utf8', windowsHide: true
        });
        assert.notEqual(run().status, 0);
        const expected = { releaseDate: '2026-10-15', build: '1.2.3-dev' };
        fs.writeFileSync(source, JSON.stringify(expected));
        assert.equal(run().status, 0);
        assert.deepEqual(JSON.parse(fs.readFileSync(path.join(client, 'version.json'), 'utf8')), expected);
        fs.writeFileSync(source, JSON.stringify({ ...expected, releaseDate: '2026-02-30' }));
        assert.notEqual(run().status, 0);
        assert.deepEqual(JSON.parse(fs.readFileSync(path.join(client, 'version.json'), 'utf8')), expected);
    } finally {
        fs.rmSync(directory, { recursive: true, force: true });
    }
});
