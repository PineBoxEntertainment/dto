import type { Application } from 'express';
import type { ApiOptions } from '../types/http.js';
import account = require('./account.js');
import events = require('./events.js');
import decks = require('./decks.js');
import cards = require('./cards.js');
import news = require('./news.js');
import user = require('./user.js');
import messages = require('./messages.js');
import banlist = require('./banlist.js');

export function init(server: Application, options: ApiOptions) {
    account.init(server, options);
    decks.init(server, options);
    cards.init(server, options);
    news.init(server, options);
    user.init(server, options);
    messages.init(server, options);
    banlist.init(server, options);
    events.init(server, options);
};
