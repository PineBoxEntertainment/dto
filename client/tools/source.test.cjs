const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { checkSource } = require('./check-source.mts');

const root = path.resolve(__dirname, '..');
test('source policy rejects unchecked files, exclusions, suppressions and broad declarations', () => {
    const output = path.join(root, 'out');
    fs.mkdirSync(output, { recursive: true });
    const fixture = fs.mkdtempSync(path.join(output, 'source-policy-'));
    const config = { compilerOptions: { strict: true, allowJs: false, skipLibCheck: false }, include: ['**/*.ts', '**/*.tsx'] };
    const save = (file, value) => fs.writeFileSync(path.join(fixture, file), value);
    save('tsconfig.json', JSON.stringify(config));
    save('Application.tsx', 'export const value: number = 1;');
    try {
        assert.equal(checkSource(fixture), 1);
        save('unchecked.jsx', 'export default () => null;');
        assert.throws(() => checkSource(fixture), /Application JavaScript/);
        fs.unlinkSync(path.join(fixture, 'unchecked.jsx'));
        for(const contents of ['// @ts-nocheck\nexport const value = 1;', 'export const value: any = 1;', 'declare module "*";', 'declare module "legacy" {}']) {
            save('Application.tsx', contents);
            assert.throws(() => checkSource(fixture), /suppression|explicit any|Unchecked module/);
        }
        save('Application.tsx', 'export const value: number = 1;');
        save('tsconfig.json', JSON.stringify({ ...config, exclude: ['Application.tsx'] }));
        assert.throws(() => checkSource(fixture), /excluded from type checking/);
        save('tsconfig.json', JSON.stringify({ ...config, compilerOptions: { ...config.compilerOptions, allowJs: true } }));
        assert.throws(() => checkSource(fixture), /must reject JavaScript/);
    } finally {
        fs.rmSync(fixture, { recursive: true, force: true });
    }
});
