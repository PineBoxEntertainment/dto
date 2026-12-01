import type { IMonkManager } from 'monk';
import type { ApiOptions } from './types/http.js';
import type { UserData, DatabaseId } from './types/user.js';
import { requiredConfig, apiErrorHandler } from './api/http.js';
import { jwtUserId } from './api/validation.js';
import express = require('express');

import bodyParser = require('body-parser');
import passport = require('passport');
import logger = require('./log.js');
import api = require('./api/index.js');
import paths = require('./paths.js');
import http = require('http');
import Raven = require('raven');
import monk from 'monk';
import passportJwt = require('passport-jwt');
const JwtStrategy = passportJwt.Strategy;
const ExtractJwt = passportJwt.ExtractJwt;

import ServiceFactory = require('./services/ServiceFactory.js');

import version = require('../version.js');

class Server {
    private configService;
    private userService;
    private isDeveloping;
    private app = express();
    server: http.Server;

    constructor(isDeveloping: boolean, database?: IMonkManager) {
        this.configService = ServiceFactory.configService();

        const db = database || monk(requiredConfig(this.configService, 'dbPath'));

        this.userService = ServiceFactory.userService(db, this.configService);
        this.isDeveloping = isDeveloping;
        this.server = http.createServer(this.app);
        this.server.on('error', (err: Error) => logger.error(err));
    }

    init(options: ApiOptions) {
        const app = this.app;
        if(!this.isDeveloping) {
            Raven.config(this.configService.getValue('sentryDsn'), { release: version.releaseDate }).install();

            app.use(Raven.requestHandler());
            app.use(Raven.errorHandler());
        }

        const opts: passportJwt.StrategyOptionsWithoutRequest = {
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            secretOrKey: requiredConfig(this.configService, 'secret')
        };

        passport.use(new JwtStrategy(opts, (jwtPayload: unknown, done) => {
            const id = jwtUserId(jwtPayload);
            if(!id) {
                return done(null, false);
            }
            this.userService.getUserById(id).then(user => {
                if(user && !user.disabled && user.verified) {
                    return done(null, user.getWireSafeDetails());
                }

                return done(null, false);
            }).catch((err: unknown) => {
                return done(err, false);
            });
        }));
        app.use(passport.initialize());

        app.use(bodyParser.json());
        app.use(bodyParser.urlencoded({ extended: false }));

        api.init(app, options);

        app.use(express.static(paths.resolve('public')));

        app.get('*', (req, res) => {
            res.sendFile(paths.resolve('public', 'index.html'));
        });

        // Define error middleware last
        app.use(apiErrorHandler);

        return this.server;
    }

    run() {
        const port = process.env.PORT || this.configService.getValue('port') || 4000;
        const listenPort = Number(port);
        if(!Number.isInteger(listenPort) || listenPort < 0 || listenPort > 65535) {
            throw new RangeError('Invalid HTTP port');
        }

        this.server.listen(listenPort, '0.0.0.0', function onStart() {
            logger.info(`==> ?? Listening on port ${port}. Open up http://0.0.0.0:${port}/ in your browser.`);
        });
    }

    serializeUser(user: Pick<UserData, '_id'> | undefined, done: (err: Error | null, id?: DatabaseId) => void) {
        if(user) {
            done(null, user._id);
        }
    }
}

export = Server;
