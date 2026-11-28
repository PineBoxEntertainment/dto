import GameAction = require('./GameAction.js');

class HandlerGameActionWrapper<Context extends object = object> extends GameAction<Context> {
    handler: (context: Context) => unknown;
    constructor({handler}: {handler: (context: Context) => unknown}) {
        super('handler');
        this.handler = handler;
    }
    allow() {
        return true;
    }
    createEvent(context: Context) {
        return this.event('__PLACEHOLDER_EVENT__', {}, () => {
            this.handler(context);
        });
    }
}
export = HandlerGameActionWrapper;
