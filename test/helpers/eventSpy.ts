import {spyObject} from './spies.js';
import type {EventParent, EventNode} from '../../server/game/types/events.js';

export function eventSpy(name: string) {
    return Object.assign(spyObject(name, ['cancel', 'emitTo', 'executeHandler', 'getConcurrentEvents',
        'executePostHandler', 'getPrimaryEvent', 'thenExecute', 'clearAttachedEvents']), {
        cancelled: false, resolved: false, parent: undefined as EventParent | null | undefined, params: {} as object,
        attachedEvents: [] as EventNode[]
    });
}
