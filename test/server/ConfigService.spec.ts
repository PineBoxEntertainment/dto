import ConfigService = require('../../server/services/ConfigService.js');
import config = require('../../server/config.js');
import fs = require('node:fs');
import os = require('node:os');
import path = require('node:path');
import { execFileSync } from 'node:child_process';

describe('Typed configuration access', () => {
    it('returns configured values unchanged', () => {
        expect(new ConfigService().getValue('dbPath')).toBe(config.dbPath);
    });

    it('warns for absent and falsy values without using the throwing get API', () => {
        const fixture = fs.mkdtempSync(path.join(os.tmpdir(), 'townsquare-config-service-'));
        if(path.dirname(fixture) !== path.resolve(os.tmpdir())) {
            throw new Error('Invalid config fixture directory');
        }
        try {
            fs.writeFileSync(path.join(fixture, 'default.json'), JSON.stringify({ mqPort: 0, requireActivation: false, appName: '' }));
            const env: NodeJS.ProcessEnv = { ...process.env, NODE_CONFIG_DIR: fixture };
            delete env.NODE_CONFIG;
            const output = execFileSync(process.execPath, ['-e', `
                const config = require(${JSON.stringify(require.resolve('../../server/config.js'))});
                const logger = require(${JSON.stringify(require.resolve('../../server/log.js'))});
                const ConfigService = require(${JSON.stringify(require.resolve('../../server/services/ConfigService.js'))});
                const warnings = [];
                logger.warn = message => warnings.push(message);
                config.get = () => { throw new Error('Throwing config access must not be used'); };
                const service = new ConfigService();
                process.stdout.write(JSON.stringify({
                    missing: service.getValue('keyPath') === undefined,
                    zero: service.getValue('mqPort'), disabled: service.getValue('requireActivation'),
                    empty: service.getValue('appName'), warnings
                }));
            `], { env, encoding: 'utf8', windowsHide: true });
            const result = JSON.parse(output);
            expect(result.missing).toBe(true);
            expect(result.zero).toBe(0);
            expect(result.disabled).toBe(false);
            expect(result.empty).toBe('');
            expect(result.warnings).toEqual(['keyPath', 'mqPort', 'requireActivation', 'appName'].map(key =>
                `Asked for config value '${key}', but it was not configured`));
        } finally {
            fs.rmSync(fixture, { recursive: true, force: true });
        }
    });
});
