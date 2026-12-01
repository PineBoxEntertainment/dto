import { checkSource } from './check-source.mts';
import { spawnSync } from 'node:child_process';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

const load = createRequire(import.meta.url);
const root = fileURLToPath(new URL('../', import.meta.url));
checkSource(root);
for(const project of ['tsconfig.json', 'tsconfig.test.json', 'tsconfig.tools.json']) {
    const result = spawnSync(process.execPath, [load.resolve('typescript/bin/tsc'), '-p', project], {
        cwd: root, stdio: 'inherit', windowsHide: true
    });
    if(result.error) {
        throw result.error;
    }
    if(result.status !== 0) {
        process.exit(result.status || 1);
    }
}
