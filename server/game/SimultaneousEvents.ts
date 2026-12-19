import type { EventNode, EventParent, EventEmitter, EventHandler } from './types/events';

class SimultaneousEvents implements EventNode {
    childEvents: EventNode[];
    postHandlers: EventHandler[];
    parent?: EventParent | null;
    parentEvent?: EventNode;
    constructor() {
        this.childEvents = [];
        this.postHandlers = [];
    }

    get activeChildEvents() {
        return this.childEvents.filter(event => !event.cancelled);
    }

    addChildEvent(event: EventNode): void {
        event.parentEvent = this;
        this.childEvents.push(event);
    }

    emitTo(emitter: EventEmitter, suffix?: string): void {
        for(const event of this.activeChildEvents) {
            event.emitTo(emitter, suffix);
        }
    }

    get resolved() {
        return this.childEvents.every(event => event.resolved);
    }

    get cancelled() {
        return this.childEvents.every(event => event.cancelled);
    }

    cancel() {
        for(const event of this.activeChildEvents) {
            event.cancel();
        }

        if(this.parent) {
            this.parent.onChildCancelled(this);
        }
    }

    executeHandler() {
        for(const event of this.activeChildEvents) {
            event.executeHandler();
        }
    }

    executePostHandler() {
        for(const event of this.activeChildEvents) {
            event.executePostHandler();
        }

        for(const postHandler of this.postHandlers) {
            postHandler(this);
        }
    }

    getConcurrentEvents(): EventNode[] {
        return this.activeChildEvents.reduce<EventNode[]>((concurrentEvents, event) => {
            return concurrentEvents.concat(event.getConcurrentEvents());
        }, []);
    }

    getPrimaryEvent(): EventNode | undefined {
        return this.activeChildEvents[0];
    }

    thenExecute(func: EventHandler): this {
        this.postHandlers.push(func);
        return this;
    }

    toString() {
        return `simultaneous(${this.activeChildEvents.map(e => e.toString()).join(', ')})`;
    }
}

export = SimultaneousEvents;
