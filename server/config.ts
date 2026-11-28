import paths = require('./paths.js');
import { createRequire } from 'node:module';
import type { ApplicationConfig } from './types/config.js';

// Load node-config only after choosing its directory, preserving explicit overrides.
process.env.NODE_CONFIG_DIR = process.env.NODE_CONFIG_DIR || paths.resolve('config');
const config: typeof import('config') = createRequire(__filename)('config');

// JSON configuration is an unchecked boundary until the service migration adds
// validation. The assertion adds known keys without changing the runtime object.
const applicationConfig = config as typeof config & ApplicationConfig;

export = applicationConfig;
