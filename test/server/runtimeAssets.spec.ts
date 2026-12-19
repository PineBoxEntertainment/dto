import fs = require('node:fs');
import path = require('node:path');
import {spawnSync} from 'node:child_process';
import paths = require('../../server/paths.js');

function withFixture(check: (fixture: ReturnType<typeof createFixture>) => void) {
    const fixture = createFixture();
    if(path.dirname(fixture.root) !== path.join(paths.root, 'testoutput')) {
        throw new Error('Unsafe packaging fixture cleanup');
    }
    try {
        check(fixture);
    } finally {
        fs.rmSync(fixture.root, {recursive: true, force: true});
    }
}
function createFixture() {
    const root = fs.mkdtempSync(path.join(paths.root, 'testoutput/runtime-assets-'));
    function write(filename: string, contents: string) {
        const target = path.join(root, filename);
        fs.mkdirSync(path.dirname(target), {recursive: true}); fs.writeFileSync(target, contents);
    }
    for(const filename of ['dist/index.js', 'dist/server/gamenode/index.js', 'index.ts', 'version.ts',
        'server/example.ts', 'ecosystem.config.cjs', 'package.json', 'package-lock.json',
        'config/default.json5', 'dtdb-data/dtr-packs.json']) {
        write(filename, '{}');
    }
    const metadata = JSON.stringify({releaseDate: '2026-10-16', build: 1});
    for(const filename of ['version.json', 'dist/version.json', 'client/dist/server-version.json']) {
        write(filename, metadata);
    }
    write('client/dist/index.html', '<html>client build</html>');
    write('client/assets/img/cards/cardback.jpg', 'card image');
    write('client/assets/img/icons/ghostrock.png', 'icon');
    write('client/assets/fonts/example.woff', 'font');
    write('client/assets/sound/example.ogg', 'sound');
    write('tools/package-runtime.js', fs.readFileSync(path.join(paths.root, 'tools/package-runtime.js'), 'utf8'));
    const client = path.join(root, 'client/dist'), assets = path.join(root, 'client/assets');
    const invoke = (...args: string[]) => spawnSync(process.execPath, [path.join(root, 'tools/package-runtime.js'), ...args],
        {cwd: paths.root, encoding: 'utf8', windowsHide: true});
    const read = (filename: string) => fs.readFileSync(path.join(root, '.release/public', filename), 'utf8');
    return {root, client, assets, write, invoke, read};
}

describe('Compiled runtime static assets', () => {
    it('packages separate client images, icons, fonts and sounds with the built client', () => withFixture(fixture => {
        fixture.write('public/img/icons/ghostrock.png', 'existing custom icon');
        const result = fixture.invoke(fixture.client, fixture.assets);
        expect(result.status).toBe(0);
        expect(fixture.read('index.html')).toBe('<html>client build</html>');
        expect(fixture.read('img/cards/cardback.jpg')).toBe('card image');
        expect(fixture.read('img/icons/ghostrock.png')).toBe('existing custom icon');
        expect(fixture.read('fonts/example.woff')).toBe('font');
        expect(fixture.read('sound/example.ogg')).toBe('sound');
    }));

    it('supports sibling assets and an already populated public directory', () => withFixture(fixture => {
        expect(fixture.invoke(fixture.client).status).toBe(0);
        expect(fixture.read('img/cards/cardback.jpg')).toBe('card image');
        fs.cpSync(fixture.assets, path.join(fixture.root, 'public'), {recursive: true});
        fs.cpSync(fixture.client, path.join(fixture.root, 'public'), {recursive: true});
        expect(fixture.invoke().status).toBe(0);
        expect(fixture.read('img/icons/ghostrock.png')).toBe('icon');
    }));

    it('preserves the previous artifact when required static assets are missing', () => withFixture(fixture => {
        fixture.write('.release/previous.txt', 'previous artifact');
        fs.unlinkSync(path.join(fixture.assets, 'img/icons/ghostrock.png'));
        const result = fixture.invoke(fixture.client, fixture.assets);
        expect(result.status).not.toBe(0);
        expect(result.stderr).toContain('Missing client static asset: img/icons/ghostrock.png');
        expect(fs.readFileSync(path.join(fixture.root, '.release/previous.txt'), 'utf8')).toBe('previous artifact');
    }));
});
