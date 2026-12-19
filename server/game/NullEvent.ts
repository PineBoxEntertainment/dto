import type { EventNode, EventEmitter, EventHandler } from './types/events';

class NullEvent<CallbackEvent extends EventNode = EventNode> implements EventNode {
    attachedEvents: EventNode[];
    cancelled: boolean;
    constructor() {
        this.attachedEvents = [];
        this.cancelled = false;
    }

    get resolved() {
        return false;
    }

    addChildEvent(_event: EventNode): void {
    }

    emitTo(_emitter: EventEmitter, _suffix?: string): void {
    }

    cancel() {
        this.cancelled = true;
    }

    replaceHandler(_handler: EventHandler): void {
    }

    executeHandler() {
    }

    executePostHandler() {
    }

    getConcurrentEvents() {
        return [this];
    }

    getPrimaryEvent() {
        return this;
    }

    thenAttachEvent(_event: EventNode): void {
    }

    thenExecute(_handler: EventHandler<CallbackEvent>): this {
        return this;
    }

    clearAttachedEvents() {
    }

    isNull() {
        return true;
    }
}

export = NullEvent;
