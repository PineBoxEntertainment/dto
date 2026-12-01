import {spiedGame, spiedPlayer, card as cardFixture} from '../../helpers/fixtures.js';

import {eventSpy} from '../../helpers/eventSpy.js';
import {reaction, reactionContext} from '../../helpers/reaction.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type {WindowContext, WindowChoice} from '../../../server/game/types/abilityWindows.js';
import Event = require('../../../server/game/event.js');
interface Fixture {
    gameSpy: Game;
    eventSpy: ReturnType<typeof eventSpy> & {name: string
    }; abilitySpy: ReturnType<typeof reaction>;
    window: BaseAbilityWindow; player: Player; card: DrawCard; context: WindowContext;
}
import BaseAbilityWindow = require('../../../server/game/gamesteps/BaseAbilityWindow');

describe('BaseAbilityWindow', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['queueStep', 'resolveAbility']);

        this.eventSpy = Object.assign(eventSpy('event'), {name: 'custom'});
        this.eventSpy.getConcurrentEvents.and.returnValue([this.eventSpy]);

        this.abilitySpy = reaction(this.gameSpy);

        this.window = new BaseAbilityWindow(this.gameSpy, {
            event: this.eventSpy,
            abilityType: 'beforereaction'
        });
    });

    describe('gatherChoices()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            const card = this.abilitySpy.card;
            const player = card.controller;
            this.window.abilityChoices = [{id: 'existing', ability: this.abilitySpy, card, player, context: reactionContext(this.gameSpy, player, card, this.abilitySpy, this.eventSpy)}];
        });

        it('should clear the existing choices', function(this: Fixture) {
            this.window.gatherChoices();

            expect(this.window.abilityChoices.length).toBe(0);
        });

        it('should emit the associated event to trigger associated abilities', function(this: Fixture) {
            this.window.gatherChoices();

            expect(this.eventSpy.emitTo).toHaveBeenCalledWith(this.gameSpy, 'beforereaction');
        });
    });

    describe('hasResolvedAbility()', function(this: Fixture) {
        describe('when the ability has not been resolved', function(this: Fixture) {
            it('should return false', function(this: Fixture) {
                expect(this.window.hasResolvedAbility(this.abilitySpy, this.eventSpy)).toBe(false);
            });
        });

        describe('when the ability has already been resolved for the specific event', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.markAbilityAsResolved(this.abilitySpy, this.eventSpy);
            });

            it('should return true', function(this: Fixture) {
                expect(this.window.hasResolvedAbility(this.abilitySpy, this.eventSpy)).toBe(true);
            });
        });

        describe('when the ability has already been resolved for a different event', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.markAbilityAsResolved(this.abilitySpy, new Event('other', {}));
            });

            it('should return true', function(this: Fixture) {
                expect(this.window.hasResolvedAbility(this.abilitySpy, this.eventSpy)).toBe(false);
            });
        });
    });

    describe('registerAbility()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player = spiedPlayer([]);
            this.card = cardFixture(this.player);
            this.context = reactionContext(this.gameSpy, this.player, this.card, this.abilitySpy, this.eventSpy);
            this.abilitySpy.card = this.card;
            this.abilitySpy.createContext.and.returnValue([this.context]);
            this.abilitySpy.canResolve.and.returnValue(true);
        });

        describe('when the ability can be registerd', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.registerAbility(this.abilitySpy, this.eventSpy);
            });

            it('should create a context', function(this: Fixture) {
                expect(this.abilitySpy.createContext).toHaveBeenCalledWith(this.eventSpy);
                expect(this.abilitySpy.createContext).toHaveBeenCalledTimes(1);
            });

            it('should register the ability', function(this: Fixture) {
                expect(this.window.abilityChoices).toContain(jasmine.objectContaining<WindowChoice>({
                    ability: this.abilitySpy,
                    card: this.card,
                    context: this.context,
                    player: this.player
                }));
            });
        });

        describe('when the ability does not meet requirements', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.abilitySpy.canResolve.and.returnValue(false);

                this.window.registerAbility(this.abilitySpy, this.eventSpy);
            });

            it('should not register choices', function(this: Fixture) {
                expect(this.window.abilityChoices.length).toBe(0);
            });
        });

        describe('when the ability has already been resolved', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.markAbilityAsResolved(this.abilitySpy, this.eventSpy);

                this.window.registerAbility(this.abilitySpy, this.eventSpy);
            });

            it('should not register choices', function(this: Fixture) {
                expect(this.window.abilityChoices.length).toBe(0);
            });
        });
    });

    describe('resolveAbility()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.context = reactionContext(this.gameSpy, this.abilitySpy.card.controller, this.abilitySpy.card, this.abilitySpy, this.eventSpy);
            this.window.resolveAbility(this.abilitySpy, this.context);
        });

        it('should resolve the ability with the game', function(this: Fixture) {
            expect(this.gameSpy.resolveAbility).toHaveBeenCalledWith(this.abilitySpy, this.context);
        });

        it('should mark the ability as resolved', function(this: Fixture) {
            expect(this.window.hasResolvedAbility(this.abilitySpy, this.eventSpy)).toBe(true);
        });
    });
});
