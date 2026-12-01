import Event = require('../../server/game/event');
import AtomicEvent = require('../../server/game/AtomicEvent');
import SimultaneousEvents = require('../../server/game/SimultaneousEvents');
import NullEvent = require('../../server/game/NullEvent');
import GroupedCardEvent = require('../../server/game/GroupedCardEvent');
import GamePipeline = require('../../server/game/gamepipeline');
import BaseStep = require('../../server/game/gamesteps/basestep');
import SimpleStep = require('../../server/game/gamesteps/simplestep');
import EventWindow = require('../../server/game/gamesteps/eventwindow');
import type { EventNode, EventWindowGame, BeforeEventHandler } from '../../server/game/types/events';

function windowGame(log: string[]): EventWindowGame {
    return {
        beforeEventHandlers: {},
        emit: name => {
            log.push(name);
        },
        openAbilityWindow: ({ abilityType }) => {
            log.push(abilityType);
        },
        openReactionBeforeWindowForAttachedEvents: () => {
            log.push('attached');
        }
    };
}

describe('typed engine foundation', () => {
    it('runs queued work before retrying a paused step and constructs factories once', () => {
        const pipeline = new GamePipeline();
        const log: string[] = [];
        let attempts = 0;
        let constructions = 0;
        pipeline.initialise(() => {
            constructions++;
            return new SimpleStep(null, () => {
                log.push('paused');
                if(attempts++ === 0) {
                    pipeline.queueStep(new SimpleStep(null, () => {
                        log.push('queued');
                    }));
                    return false;
                }
            });
        });
        expect(pipeline.continue()).toBe(true);
        expect(log).toEqual(['paused', 'queued', 'paused']);
        expect(constructions).toBe(1);
        expect(pipeline.getCurrentStep()).toBeUndefined();
    });

    it('keeps a nested step while cancellation leaves work to finish', () => {
        class Nested extends BaseStep {
            pipeline = new GamePipeline();
            cancelled = false;
            cancelStep() {
                this.cancelled = true;
            }
            isComplete() {
                return this.pipeline.length === 0;
            }
        }
        const nested = new Nested(null);
        nested.pipeline.initialise(new SimpleStep(null, () => false));
        const pipeline = new GamePipeline();
        pipeline.initialise(nested);
        pipeline.cancelStep();
        expect(nested.cancelled).toBe(true);
        expect(pipeline.getCurrentStep()).toBe(nested);
        expect(pipeline.getDebugInfo()).toEqual({
            pipeline: [{ Nested: { pipeline: [{ SimpleStep: '() => false' }], queue: [] } }], queue: []
        });
        nested.pipeline.clear();
        pipeline.cancelStep();
        expect(pipeline.length).toBe(0);
    });

    it('rejects stale prompt commands without dispatching them', () => {
        const player = { name: 'Alice' };
        const _card = { code: 'card' };
        const calls: string[] = [];
        class Prompt extends BaseStep<null, typeof player, typeof _card, string> {
            isCorrectPrompt(id?: string | null) {
                return id === 'active';
            }
            onMenuCommand(_player: typeof player, arg: string) {
                calls.push(arg); return true;
            }
        }
        const pipeline = new GamePipeline<typeof player, typeof _card, string>();
        pipeline.initialise(new Prompt(null));
        expect(pipeline.handleMenuCommand(player, 'stale', undefined, 'old')).toBe(false);
        expect(pipeline.handleMenuCommand(player, 'current', undefined, 'active')).toBe(true);
        expect(calls).toEqual(['current']);
    });

    it('shares direct payload properties with typed handlers and post handlers', () => {
        const seen: number[] = [];
        const event = Event.create('onGhostRockGained', { player: { name: 'Alice' }, amount: 2 },
            current => {
                current.amount++; seen.push(current.amount);
            },
            current => {
                seen.push(current.amount);
            });
        event.thenExecute(current => {
            seen.push(current.amount * 2);
        });
        event.executeHandler();
        event.executePostHandler();
        expect(event.amount).toBe(3);
        expect(event.params.amount).toBe(2);
        expect(seen).toEqual([3, 3, 6]);
    });

    it('preserves payload access in replacement handlers', () => {
        const event = Event.create('onGhostRockGained', { player: {}, amount: 2 });
        event.replaceHandler(current => {
            current.amount = 7;
        });
        event.executeHandler();
        expect(event.amount).toBe(7);
        expect(event.handlerReplaced).toBe(true);
    });

    it('rejects falsy reserved fields and lifecycle methods before copying payloads', () => {
        expect(() => new Event('bad', { parent: null })).toThrowError(/parent/);
        expect(() => new Event('bad', { handlerReplaced: false })).toThrowError(/handlerReplaced/);
        expect(() => new Event('bad', { cancel: null })).toThrowError(/cancel/);
        expect(() => new Event('bad', JSON.parse('{"__proto__":null}') as object)).toThrowError(/__proto__/);
    });

    it('cancels an atomic group when a child cancels without recursive notifications', () => {
        const group = new AtomicEvent();
        const child = new Event('first', {});
        const other = new Event('second', {});
        const notified: EventNode[] = [];
        group.parent = { onChildCancelled: event => {
            notified.push(event);
        } };
        group.addChildEvent(child);
        group.addChildEvent(other);
        child.cancel();
        expect(group.cancelled).toBe(true);
        expect(other.cancelled).toBe(true);
        expect(other.parent).toBeNull();
        expect(group.getConcurrentEvents()).toEqual([]);
        expect(group.getPrimaryEvent()).toBeUndefined();
        expect(notified).toEqual([group]);
    });

    it('keeps other simultaneous children active when one child cancels', () => {
        const log: string[] = [];
        const group = new SimultaneousEvents();
        const first = new Event('first', {}, () => {
            log.push('first');
        });
        const second = new Event('second', {}, () => {
            log.push('second');
        });
        group.addChildEvent(first);
        group.addChildEvent(second);
        group.thenExecute(() => {
            log.push('post');
        });
        first.cancel();
        expect(first.parentEvent).toBe(group);
        expect(group.cancelled).toBe(false);
        expect(group.getPrimaryEvent()).toBe(second);
        expect(group.getConcurrentEvents()).toEqual([second]);
        group.executeHandler();
        group.executePostHandler();
        expect(log).toEqual(['second', 'post']);
    });

    it('reports empty primary events and rejects a post handler on an empty atomic group', () => {
        const atomic = new AtomicEvent();
        expect(atomic.getPrimaryEvent()).toBeUndefined();
        expect(new SimultaneousEvents().getPrimaryEvent()).toBeUndefined();
        expect(() => atomic.thenExecute(() => true)).toThrowError(/empty atomic event/);
    });

    it('removes cancelled grouped cards and cancels the group after the last card', () => {
        const first = { code: 'first' };
        const second = { code: 'second' };
        const group = new GroupedCardEvent('group', { cards: [first, second] });
        const firstEvent = new Event('first', { card: first });
        const secondEvent = new Event('second', { card: second });
        group.addChildEvent(firstEvent);
        group.addChildEvent(secondEvent);
        firstEvent.cancel();
        expect(group.cards).toEqual([second]);
        expect(group.cancelled).toBe(false);
        secondEvent.cancel();
        expect(group.cards).toEqual([]);
        expect(group.cancelled).toBe(true);
    });

    it('replaces grouped card identities and ignores mismatched replacement counts', () => {
        const original = { code: 'old' };
        const replacement = { code: 'new' };
        const group = new GroupedCardEvent('group', { cards: [original] });
        const child = new Event('child', { card: original });
        group.addChildEvent(child);
        group.replaceCards([]);
        expect(group.cards).toEqual([original]);
        group.replaceCards([replacement]);
        expect(child.card).toBe(replacement);
        expect(group.cards).toEqual([replacement]);
    });

    it('moves attached events into the child lifecycle only when cleared', () => {
        const parent = new Event('parent', {});
        const attached = new Event('attached', {});
        parent.thenAttachEvent(attached);
        expect(parent.getConcurrentEvents()).toEqual([parent]);
        parent.clearAttachedEvents();
        expect(attached.parent).toBe(parent);
        expect(parent.attachedEvents).toEqual([]);
        expect(parent.getConcurrentEvents()).toEqual([parent, attached]);
    });

    it('retains null event behavior through a real event window', () => {
        const log: string[] = [];
        const event = new NullEvent();
        const window = new EventWindow(windowGame(log), event);
        expect(window.continue()).toBe(true);
        expect(event.resolved).toBe(false);
        expect(event.isNull()).toBe(true);
        expect(log).toEqual(['traitbeforereaction', 'beforereaction', 'attached', 'traitreaction', 'reaction']);
    });

    it('runs before handlers once and preserves the complete reaction ordering', () => {
        const log: string[] = [];
        const game = windowGame(log);
        const before: BeforeEventHandler = {
            condition: () => true, handler: () => {
                log.push('before');
            }, useOnce: true
        };
        game.beforeEventHandlers.test = [before];
        const event = new Event('test', {}, () => {
            log.push('handler');
        }, () => {
            log.push('post');
        });
        const window = new EventWindow(game, event, () => {
            log.push('callback');
        });
        expect(window.continue()).toBe(true);
        expect(log).toEqual(['before', 'traitbeforereaction', 'beforereaction', 'handler', 'attached',
            'post', 'callback', 'test', 'traitreaction', 'reaction', 'callback']);
        expect(game.beforeEventHandlers.test).toEqual([]);
        expect(window.isComplete()).toBe(true);
    });

    it('suppresses handlers and reactions when a before handler cancels an event', () => {
        const log: string[] = [];
        const game = windowGame(log);
        game.beforeEventHandlers.test = [{ condition: () => true, handler: event => event.cancel() }];
        const event = new Event('test', {}, () => {
            log.push('handler');
        }, () => {
            log.push('post');
        });
        const window = new EventWindow(game, event);
        expect(window.continue()).toBe(true);
        expect(event.cancelled).toBe(true);
        expect(log).toEqual([]);
    });
});
