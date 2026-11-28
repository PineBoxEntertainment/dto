import type { EventNode, EventParent, EventEmitter, EventHandler, EventPayloads, KnownEventName } from './types/events';

const ReservedEventParamKeys = [
    'attachedEvents',
    'cancelled',
    'childEvents',
    'handler',
    'name',
    'params',
    'parent',
    'postHandlers',
    'handlerReplaced',
    'parentEvent',
    '__proto__'
];

class Event<Payload extends object = object> implements EventNode, EventParent {
    name: string;
    cancelled: boolean;
    handler: EventHandler<Event<Payload> & Payload>;
    postHandlers: EventHandler<Event<Payload> & Payload>[];
    childEvents: EventNode[];
    attachedEvents: EventNode[];
    params: Payload;
    handlerReplaced: boolean;
    parent?: EventParent | null;
    parentEvent?: EventNode;
    declare card?: unknown;

    // Payload properties are copied by the constructor for legacy JS callers.
    // The factory exposes that same intersection to new typed callers and
    // checks the pilot event names/payloads without a catch-all index signature.
    static create<Name extends KnownEventName>(name: Name, params: EventPayloads[NoInfer<Name>],
        handler?: EventHandler<Event<EventPayloads[Name]> & EventPayloads[Name]>,
        postHandler?: EventHandler<Event<EventPayloads[Name]> & EventPayloads[Name]>
    ): Event<EventPayloads[Name]> & EventPayloads[Name] {
        return new Event(name, params, handler, postHandler).withPayload();
    }

    withPayload(): this & Payload {
        // assignParamProperties has copied these fields onto this instance.
        return this as this & Payload;
    }
    constructor(name: string, params: Payload, handler?: EventHandler<Event<Payload> & Payload>, postHandler?: EventHandler<Event<Payload> & Payload>);
    constructor(name: string, params: Payload = {} as Payload,
        handler: EventHandler<Event<Payload> & Payload> = () => true,
        postHandler: EventHandler<Event<Payload> & Payload> = () => true) {
        this.name = name;
        this.cancelled = false;
        this.handler = handler;
        this.postHandlers = [postHandler];
        this.childEvents = [];
        this.attachedEvents = [];
        this.params = params;
        this.handlerReplaced = false;

        this.assignParamProperties(params);
    }

    assignParamProperties(params: Payload): void {
        const reservedKeys = Object.keys(params).filter(key =>
            ReservedEventParamKeys.includes(key) || Object.prototype.hasOwnProperty.call(Event.prototype, key));
        if(reservedKeys.length !== 0) {
            throw new Error(`Event '${this.name}' cannot have params with keys: ${reservedKeys.map(key => `'${key}'`).join(', ')}`);
        }

        Object.assign(this, params);
    }

    get resolved() {
        return !this.cancelled;
    }

    addChildEvent(event: EventNode): void {
        event.parent = this;
        this.childEvents.push(event);
    }

    emitTo(emitter: EventEmitter, suffix?: string): void {
        const fullName = suffix ? `${this.name}:${suffix}` : this.name;
        emitter.emit(fullName, this);

        for(const event of this.childEvents) {
            event.emitTo(emitter, suffix);
        }
    }

    cancel() {
        this.cancelled = true;

        for(const event of this.childEvents) {
            event.cancel();
        }

        if(this.parent) {
            this.parent.onChildCancelled(this);
        }
    }

    replaceHandler(handler: EventHandler<Event<Payload> & Payload>): void {
        this.handler = handler;
        this.handlerReplaced = true;
    }

    executeHandler() {
        this.handler(this.withPayload());

        for(const event of this.childEvents) {
            event.executeHandler();
        }
    }

    executePostHandler() {
        for(const postHandler of this.postHandlers) {
            postHandler(this.withPayload());
        }
    }

    onChildCancelled(event: EventNode): void {
        this.childEvents = this.childEvents.filter(e => e !== event);
    }

    getConcurrentEvents(): EventNode[] {
        return this.childEvents.reduce<EventNode[]>((concurrentEvents, event) => {
            return concurrentEvents.concat(event.getConcurrentEvents());
        }, [this]);
    }

    getPrimaryEvent() {
        return this;
    }

    thenAttachEvent(event: EventNode): void {
        this.attachedEvents.push(event);
    }

    thenExecute(func: EventHandler<Event<Payload> & Payload>): this {
        this.postHandlers.push(func);
        return this;
    }

    clearAttachedEvents() {
        for(const event of this.attachedEvents) {
            this.addChildEvent(event);
        }
        this.attachedEvents = [];
    }

    toString() {
        if(this.childEvents.length !== 0) {
            return `${this.name} + children(${this.childEvents.map(e => e.toString()).join(', ')})`;
        }

        return this.name;
    }

    isNull() {
        return false;
    }
}

export = Event;
