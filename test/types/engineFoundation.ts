import Event = require('../../server/game/event');
import GamePipeline = require('../../server/game/gamepipeline');
import SimpleStep = require('../../server/game/gamesteps/simplestep');
import AtomicEvent = require('../../server/game/AtomicEvent');
import type { EventNode } from '../../server/game/types/events';

type Assert<T extends true> = T;
type IsTyped<T> = 0 extends (1 & T) ? false : true;
export type PrimaryEventMayBeAbsent = Assert<undefined extends ReturnType<AtomicEvent['getPrimaryEvent']> ? true : false>;
export type ConcurrentEventsAreTyped = Assert<IsTyped<ReturnType<EventNode['getConcurrentEvents']>[number]>>;

export function checkEngineContracts(): void {
    const event = Event.create('onGhostRockGained', { player: {}, amount: 2 }, current => {
        const amount: number = current.amount;
        void amount;
        // @ts-expect-error Handler payloads retain their event-specific fields.
        current.amount = 'two';
        // @ts-expect-error Unknown identities must be narrowed before using engine methods.
        current.player.drawCards(2);
    });
    const amount: number = event.amount;
    const pipeline = new GamePipeline<{ name: string }, { code: string }, string>();
    pipeline.queueStep(new SimpleStep(null, () => undefined));
    pipeline.handleCardClicked({ name: 'Alice' }, { code: 'card' });
    void amount;
    // @ts-expect-error Names and their payloads must correspond.
    Event.create('onGhostRockGained', { card: {} });
    // @ts-expect-error Misspelled event names are rejected by the typed factory.
    Event.create('onGhostRockGain', { player: {}, amount: 2 });
    // @ts-expect-error Event amounts cannot be strings.
    Event.create('onGhostRockGained', { player: {}, amount: 'two' });
    // @ts-expect-error Event payloads do not allow lifecycle overwrites.
    Event.create('onGhostRockGained', { player: {}, amount: 2, cancelled: false });
    // @ts-expect-error Game pipelines retain the caller's player type.
    pipeline.handleCardClicked('Alice', { code: 'card' });
    // @ts-expect-error Game pipelines retain the caller's card type.
    pipeline.handleCardClicked({ name: 'Alice' }, 'card');
    // @ts-expect-error A queued callback must create a complete pipeline step.
    pipeline.queueStep(() => ({ continue: () => true }));
    // @ts-expect-error A simple step cannot complete with an arbitrary object.
    new SimpleStep(null, () => ({ done: true }));
    // @ts-expect-error Empty atomic events need a guard before using a primary event.
    new AtomicEvent().getPrimaryEvent().cancel();
}
