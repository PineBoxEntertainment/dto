import {spyObject, type SpyMethods, type WithSpies} from '../../helpers/spies.js';
import {eventSpy} from '../../helpers/eventSpy.js';
import type {EventHandler} from '../../../server/game/types/events.js';
import {spiedGame, player, card} from '../../helpers/fixtures.js';
import type DrawCard = require('../../../server/game/drawcard.js');
import type Player = require('../../../server/game/player.js');
import type Game = require('../../../server/game/game.js');
type Context = {props: string; game: Game; player: Player; source: DrawCard};
type Action = ThenAbilityAction<DrawCard, Player, Game, Context>;
interface Fixture {
    eventSpy: ReturnType<typeof eventSpy>;
    internalActionSpy: SpyMethods<'allow' | 'createEvent'>;
    gameSpy: WithSpies<Game, 'popAbilityContext' | 'pushAbilityContext' | 'resolveAbility'>;
    context: Context;
    abilityProps: {handler: () => boolean
    }; action: Action; thenExecute: EventHandler; }
import ThenAbilityAction = require('../../../server/game/GameActions/ThenAbilityAction');
import ThenClauseAbility = require('../../../server/game/ThenClauseAbility');

describe('ThenAbilityAction', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.eventSpy = eventSpy('event');
        this.eventSpy.resolved = true;
        this.internalActionSpy = spyObject('action', ['allow', 'createEvent']);
        this.internalActionSpy.createEvent.and.returnValue(this.eventSpy);
        this.gameSpy = spiedGame(['popAbilityContext', 'pushAbilityContext', 'resolveAbility']);
        const participant = player(this.gameSpy);
        this.context = { props: 'external', game: this.gameSpy, player: participant, source: card(participant) };
    });

    describe('when passed a properties object', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.abilityProps = { handler: () => true };
            this.action = new ThenAbilityAction<DrawCard, Player, Game, Context>(this.internalActionSpy, this.abilityProps);
        });

        describe('allow()', function(this: Fixture) {
            it('should call allow on the internal action', function(this: Fixture) {
                this.action.allow(this.context);

                expect(this.internalActionSpy.allow).toHaveBeenCalledWith(this.context);
            });

            it('should return the value of the internal allow call', function(this: Fixture) {
                this.internalActionSpy.allow.and.returnValue(true);

                expect(this.action.allow(this.context)).toBe(true);
            });
        });

        describe('createEvent()', function(this: Fixture) {
            it('should call createEvent on the internal action', function(this: Fixture) {
                this.action.createEvent(this.context);

                expect(this.internalActionSpy.createEvent).toHaveBeenCalledWith(this.context);
            });

            it('should return the value of the internal createEvent call', function(this: Fixture) {
                expect(this.action.createEvent(this.context)).toBe(this.eventSpy);
            });

            describe('the thenExecute function', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.eventSpy.thenExecute.and.callFake((thenExecute: EventHandler) => {
                        this.thenExecute = thenExecute;
                    });

                    this.action.createEvent(this.context);
                });

                it('creates and resolves the associated ability', function(this: Fixture) {
                    this.thenExecute(this.eventSpy);

                    expect(this.gameSpy.resolveAbility).toHaveBeenCalledWith(jasmine.any(ThenClauseAbility), jasmine.any(Object));
                });

                it('does not resolve the ability if the event failed to fully resolve', function(this: Fixture) {
                    this.eventSpy.resolved = false;
                    this.thenExecute(this.eventSpy);

                    expect(this.gameSpy.resolveAbility).not.toHaveBeenCalled();
                });
            });
        });
    });
});
