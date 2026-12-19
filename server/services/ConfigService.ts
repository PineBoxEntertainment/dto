import config = require('../config.js');
import logger = require('../log.js');
import type { ApplicationConfig } from '../types/config.js';

class ConfigService {
    getValue<K extends keyof ApplicationConfig>(key: K): ApplicationConfig[K] {
        if(!config[key]) {
            logger.warn(`Asked for config value '${key}', but it was not configured`);
        }

        return config[key];
    }
}

export = ConfigService;
