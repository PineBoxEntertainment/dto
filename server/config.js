const paths = require('./paths');

// Preserve explicit overrides while making compiled startup independent of cwd.
process.env.NODE_CONFIG_DIR = process.env.NODE_CONFIG_DIR || paths.resolve('config');

module.exports = require('config');
