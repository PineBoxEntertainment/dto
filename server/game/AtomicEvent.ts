import type { EventNode, EventParent, EventEmitter, EventHandler } from './types/events';

class AtomicEvent implements EventNode {
    cancelled: boolean;
    childEvents: EventNode[];
    attachedEvents: EventNode[];
    params: object;
    parent?: EventParent | null;
    parentEvent?: EventNode;
    constructor() {
        this.cancelled = false;
        this.childEvents = [];
        this.attachedEvents = [];
        this.params = {};
    }

    get resolved() {
        return !this.cancelled && this.childEvents.every(event => event.resolved);
    }

    addChildEvent(event: EventNode): void {
        this.params = Object.assign({}, event.params, this.params);
        Object.assign(this, this.params);

        event.parent = this;
        this.childEvents.push(event);
    }

    emitTo(emitter: EventEmitter, suffix?: string): void {
        for(const event of this.childEvents) {
            event.emitTo(emitter, suffix);
        }
    }

    cancel() {
        this.cancelled = true;

        for(const event of this.childEvents) {
            // Disassociate the child with the parent so that indirect calls to
            // onChildCancelled are not made. This will prevent an infinite loop.
            event.parent = null;
            event.cancel();
        }

        this.childEvents = [];

        if(this.parent) {
            this.parent.onChildCancelled(this);
        }
    }

    replaceHandler(handler: EventHandler): void {
        if(this.childEvents.length !== 0) {
            this.childEvents[0].replaceHandler?.(handler);
        }
    }

    executeHandler() {
        for(const event of this.childEvents) {
            event.executeHandler();
        }
    }

    executePostHandler() {
        for(const event of this.childEvents) {
            event.executePostHandler();
        }
    }

    onChildCancelled(event: EventNode): void {
        this.childEvents = this.childEvents.filter(e => e !== event);
        this.cancel();
    }

    getConcurrentEvents(): EventNode[] {
        return this.childEvents.reduce<EventNode[]>((concurrentEvents, event) => concurrentEvents.concat(event.getConcurrentEvents()), []);
    }

    getPrimaryEvent(): EventNode | undefined {
        return this.childEvents[0];
    }

    thenExecute(func: EventHandler): this {
        const primaryEvent = this.getPrimaryEvent();
        if(!primaryEvent) {
            throw new Error('Cannot add a post handler to an empty atomic event');
        }
        primaryEvent.thenExecute(func);
        return this;
    }

    toString() {
        return `atomic(${this.childEvents.map(e => e.toString()).join(' + ')})`;
    }
}

export = AtomicEvent;
