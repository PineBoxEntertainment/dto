import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';

const ignored = new Set(['.git', 'node_modules', 'dist', 'out', 'coverage', 'playwright-report', 'test-results', 'server-source', 'assets']);
const configFiles = new Set(['webpack.common.js', 'webpack.dev.js', 'webpack.production.js', 'OctoWebpackPlugin.js', 'eslint.config.mjs', 'playwright.config.cjs']);
const javascript = /\.(?:[cm]?js|jsx)$/;
const typescript = /\.(?:[cm]?ts|tsx)$/;

export function checkSource(root: string): number {
    const input = ts.readConfigFile(path.join(root, 'tsconfig.json'), ts.sys.readFile);
    if(input.error) {
        throw new Error(ts.flattenDiagnosticMessageText(input.error.messageText, '\n'));
    }
    const config = ts.parseJsonConfigFileContent(input.config, ts.sys, root);
    if(config.options.allowJs || !config.options.strict || config.options.skipLibCheck) {
        throw new Error('Application checking must reject JavaScript and keep strict library checking');
    }
    const checked = new Set(config.fileNames.map(file => path.resolve(file)));
    let count = 0;
    function walk(directory: string) {
        for(const entry of fs.readdirSync(directory, { withFileTypes: true })) {
            if(ignored.has(entry.name)) {
                continue;
            }
            const absolute = path.join(directory, entry.name);
            const relative = path.relative(root, absolute).replaceAll('\\', '/');
            if(entry.isSymbolicLink()) {
                throw new Error('Unexpected source link: ' + relative);
            }
            if(entry.isDirectory()) {
                walk(absolute); continue;
            }
            // Executable tooling/configuration and archived Cucumber reference
            // files deliberately remain JavaScript, outside application projects.
            const tool = relative.startsWith('tools/') || relative.startsWith('e2e/') || relative.startsWith('features/') || configFiles.has(relative);
            if(javascript.test(relative) && !tool) {
                throw new Error('Application JavaScript is not allowed: ' + relative);
            }
            if(!typescript.test(relative) || tool) {
                continue;
            }
            if(!/\.test\.[cm]?tsx?$/.test(relative) && relative !== 'setupTests.ts' && !checked.has(absolute)) {
                throw new Error('Application source is excluded from type checking: ' + relative);
            }
            const contents = fs.readFileSync(absolute, 'utf8');
            const source = ts.createSourceFile(absolute, contents, ts.ScriptTarget.Latest, true);
            function inspect(node: ts.Node) {
                if(node.kind === ts.SyntaxKind.AnyKeyword) {
                    throw new Error('Application explicit any is not allowed: ' + relative);
                }
                if(ts.isModuleDeclaration(node) && ts.isStringLiteral(node.name)) {
                    const name = node.name.text;
                    const style = /^\*\.(css|less|scss)$/.test(name);
                    if(!style && (!node.body || (ts.isModuleBlock(node.body) && node.body.statements.length === 0) || name === '*' || /\*.*\.(?:js|jsx|ts|tsx)$/.test(name))) {
                        throw new Error('Unchecked module declaration is not allowed: ' + relative);
                    }
                }
                ts.forEachChild(node, inspect);
            }
            inspect(source);
            const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, ts.LanguageVariant.JSX, contents);
            for(let kind = scanner.scan(); kind !== ts.SyntaxKind.EndOfFileToken; kind = scanner.scan()) {
                if((kind === ts.SyntaxKind.SingleLineCommentTrivia || kind === ts.SyntaxKind.MultiLineCommentTrivia) && /@ts-(?:ignore|nocheck|expect-error)\b/.test(scanner.getTokenText())) {
                    throw new Error('Application type suppression is not allowed: ' + relative);
                }
            }
            count++;
        }
    }
    walk(root);
    return count;
}

const root = fileURLToPath(new URL('../', import.meta.url));
if(process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
    console.info('Checked source policy for ' + checkSource(root) + ' TypeScript files');
}
