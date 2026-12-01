import paths = require('./paths.js');
import { createRequire } from 'node:module';
import type { ApplicationConfig } from './types/config.js';

// Load node-config only after choosing its directory, preserving explicit overrides.
process.env.NODE_CONFIG_DIR = process.env.NODE_CONFIG_DIR || paths.resolve('config');
const config: typeof import('config') = createRequire(__filename)('config');

// node-config loads local JSON outside the compiler. This assertion adds the
// known key contract without changing the runtime object. Required settings are
// checked by their consumers; see docs/typescript-contracts.md for this boundary.
const applicationConfig = config as typeof config & ApplicationConfig;

export = applicationConfig;
