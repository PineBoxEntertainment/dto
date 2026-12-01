// Isolate the server's avatar download from Gravatar in disposable browser runs.
const path = require('node:path');
const paths = require(path.join(process.env.TOWNSQUARE_ROOT, 'dist/server/paths.js'));
const resolvePath = paths.resolve;
paths.resolve = (...segments) => {
    if(process.env.TOWNSQUARE_E2E_PUBLIC_DIR && segments[0] === 'public') {
        return path.resolve(process.env.TOWNSQUARE_E2E_PUBLIC_DIR, ...segments.slice(1));
    }
    if(typeof segments[0] === 'string' && segments[0].replaceAll('\\', '/').startsWith('public/img/avatar/')) {
        return path.resolve(process.cwd(), ...segments);
    }
    return resolvePath(...segments);
};
const util = require(path.join(process.env.TOWNSQUARE_ROOT, 'dist/server/util.js'));
const original = util.httpRequest;
util.httpRequest = (url, options) => {
    const hostname = new URL(url).hostname;
    if(hostname === 'gravatar.com' || hostname.endsWith('.gravatar.com')) {
        return Promise.resolve(Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aWTkAAAAASUVORK5CYII=', 'base64'));
    }
    return original(url, options);
};
