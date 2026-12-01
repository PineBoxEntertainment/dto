import metadata = require('../../version.js');
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import paths = require('../../server/paths.js');

// Node tooling executes from the source root, independently of the TS build.
// This small boundary contract is exercised against its real runtime exports.
const { releaseMetadata }: {
    releaseMetadata(build: string, releaseDate: string): { build: string; releaseDate: string };
} = createRequire(paths.resolve('package.json'))('./tools/write-version.js');

describe('Release metadata', () => {
    it('keeps the CommonJS version shape and compiled JSON aligned', () => {
        const source: unknown = JSON.parse(readFileSync(paths.resolve('version.json'), 'utf8'));
        expect<unknown>(metadata).toEqual(source);
        expect(Object.keys(metadata).sort()).toEqual(['build', 'releaseDate']);
        expect(releaseMetadata(metadata.build, metadata.releaseDate)).toEqual(metadata);
    });
    it('generates stable production and development metadata', () => {
        expect(releaseMetadata('1.2.3', '2026-10-15')).toEqual({ releaseDate: '2026-10-15', build: '1.2.3' });
        expect(releaseMetadata('1.2.3-dev', '2026-10-15').build).toBe('1.2.3-dev');
    });
    it('rejects invalid dates and build identifiers', () => {
        for(const date of ['2026-02-30', '2026-13-01', '15/10/2026', 'invalid']) {
            expect(() => releaseMetadata('1.2.3', date)).toThrow();
        }
        expect(() => releaseMetadata('unknown', '2026-10-15')).toThrow();
    });
});
