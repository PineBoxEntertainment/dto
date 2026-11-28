const path = require('node:path');
const root = path.resolve(process.env.TOWNSQUARE_ROOT || __dirname);
const shared = {
    cwd: root,
    interpreter: process.execPath,
    node_args: '--enable-source-maps',
    instances: 1,
    exec_mode: 'fork',
    env: {
        NODE_ENV: process.env.NODE_ENV || 'production',
        TOWNSQUARE_ROOT: root,
        NODE_CONFIG_DIR: process.env.NODE_CONFIG_DIR || path.join(root, 'config'),
        TOWNSQUARE_LOG_DIR: process.env.TOWNSQUARE_LOG_DIR || path.join(root, 'server/logs')
    }
};

module.exports = { apps: [
    { ...shared, name: process.env.TOWNSQUARE_LOBBY_NAME || 'townsquare-lobby', script: path.join(root, 'dist/index.js'),
        env: { ...shared.env, ...(process.env.LOBBY_PORT ? { PORT: process.env.LOBBY_PORT } : {}) } },
    { ...shared, name: process.env.TOWNSQUARE_GAME_NAME || 'townsquare-game', script: path.join(root, 'dist/server/gamenode/index.js'),
        env: { ...shared.env, ...(process.env.GAME_PORT ? { PORT: process.env.GAME_PORT } : {}),
            ...(process.env.SERVER ? { SERVER: process.env.SERVER } : {}) } }
] };
