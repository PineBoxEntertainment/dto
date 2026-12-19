import Event = require('../../server/game/event.js');

export function immediateEvent<Payload extends object>(name: string, params: Payload,
    handler?: (event: Event<Payload> & Payload) => unknown) {
    const event = new Event(name, params).withPayload();
    handler?.(event);
    return event;
}
