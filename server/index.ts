import Server = require('./server.js');
import Lobby = require('./lobby.js');
import pmx = require('pmx');
import monk from 'monk';
import ServiceFactory = require('./services/ServiceFactory.js');
import {requiredConfig} from './api/http.js';
import {registerLobbyActions} from './monitoring.js';

const configService = ServiceFactory.configService();

function runServer(): void {
    const options = {db: monk(requiredConfig(configService, 'dbPath'))};
    const server = new Server(process.env.NODE_ENV !== 'production');
    const httpServer = server.init(options);
    const lobby = new Lobby(httpServer, options);

    registerLobbyActions(lobby, pmx);
    server.run();
}

export = runServer;
