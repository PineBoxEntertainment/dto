import pmx = require('pmx');

import GameServer = require('./gameserver.js');
import {registerGameActions} from '../monitoring.js';

const server = new GameServer();

registerGameActions(server, pmx);
