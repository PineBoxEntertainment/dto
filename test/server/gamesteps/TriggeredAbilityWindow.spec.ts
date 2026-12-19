import {spiedGame, spiedPlayer, card as cardFixture} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';
import {eventSpy} from '../../helpers/eventSpy.js';
import {reaction, reactionContext} from '../../helpers/reaction.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type {WindowContext} from '../../../server/game/types/abilityWindows.js';

interface Fixture {
    player1Spy: Player;
    player2Spy: Player;
    gameSpy: WithSpies<Game, 'getPlayersInFirstPlayerOrder' | 'promptForSelect' | 'resolveAbility'>;
    eventSpy: ReturnType<typeof eventSpy> & {name: string
    };
    window: WithSpies<TriggeredAbilityWindow, 'gatherChoices' | 'resolveAbility'>;
    context1: WindowContext; context2: WindowContext; context3: WindowContext;
    abilityCard1: DrawCard; abilityCard2: DrawCard; abilityCard3: DrawCard;
    ability1Spy: ReturnType<typeof reaction>; ability2Spy: ReturnType<typeof reaction>; ability3Spy: ReturnType<typeof reaction>;
    result: boolean | undefined;
}
import TriggeredAbilityWindow = require('../../../server/game/gamesteps/TriggeredAbilityWindow');

// M2 TODO add timer tests
describe('TriggeredAbilityWindow', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.player1Spy = spiedPlayer([]);
        this.player2Spy = spiedPlayer([]);
        this.player1Spy.name = 'player1'; this.player1Spy.id = 'player1';
        this.player2Spy.name = 'player2'; this.player2Spy.id = 'player2';

        this.player1Spy.noTimer = true;
        this.player2Spy.noTimer = true;
        this.player1Spy.timerSettings = { actions: false, abilities: false };
        this.player2Spy.timerSettings = { actions: false, abilities: false };

        this.gameSpy = spiedGame(['getPlayersInFirstPlayerOrder', 'promptForSelect', 'resolveAbility']);
        this.gameSpy.getPlayersInFirstPlayerOrder.and.returnValue([this.player1Spy, this.player2Spy]);

        this.eventSpy = Object.assign(eventSpy('event'), {name: 'custom'});
        this.eventSpy.attachedEvents = [];
        this.eventSpy.getConcurrentEvents.and.returnValue([this.eventSpy]);
        this.eventSpy.getPrimaryEvent.and.returnValue(this.eventSpy);

        this.window = spyMethods(new TriggeredAbilityWindow(this.gameSpy, {
            event: this.eventSpy,
            abilityType: 'beforereaction'
        }), ['gatherChoices', 'resolveAbility']);

        this.abilityCard1 = cardFixture(this.player1Spy, {title: 'The Card'});
        this.abilityCard1.location = 'play area';
        this.ability1Spy = reaction(this.gameSpy, this.abilityCard1);
        this.context1 = reactionContext(this.gameSpy, this.player1Spy, this.abilityCard1, this.ability1Spy, this.eventSpy);
        this.ability1Spy.createContext.and.returnValue([this.context1]);
        this.ability1Spy.canResolve.and.returnValue(true);

        this.abilityCard2 = cardFixture(this.player1Spy, {title: 'The Card 2'});
        this.abilityCard2.location = 'play area';
        this.ability2Spy = reaction(this.gameSpy, this.abilityCard2);
        this.context2 = reactionContext(this.gameSpy, this.player1Spy, this.abilityCard2, this.ability2Spy, this.eventSpy);
        this.ability2Spy.createContext.and.returnValue([this.context2]);
        this.ability2Spy.canResolve.and.returnValue(true);

        this.abilityCard3 = cardFixture(this.player2Spy, {title: 'Their Card'});
        this.abilityCard3.location = 'play area';
        this.ability3Spy = reaction(this.gameSpy, this.abilityCard3);
        this.context3 = reactionContext(this.gameSpy, this.player2Spy, this.abilityCard3, this.ability3Spy, this.eventSpy);
        this.ability3Spy.createContext.and.returnValue([this.context3]);
        this.ability3Spy.canResolve.and.returnValue(true);
    });

    describe('continue()', function(this: Fixture) {
        describe('when there are no remaining players', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                // There are remaining choices, but both players have passed
                this.window.gatherChoices.and.callFake(() => {
                    this.window.registerAbility(this.ability1Spy, this.eventSpy);
                    this.window.registerAbility(this.ability2Spy, this.eventSpy);
                    this.window.registerAbility(this.ability3Spy, this.eventSpy);
                });
                this.window.players = [];
                this.result = this.window.continue();
            });

            it('should not prompt', function(this: Fixture) {
                expect(this.gameSpy.promptForSelect).not.toHaveBeenCalled();
            });

            it('should complete the prompt', function(this: Fixture) {
                expect(this.result).toBe(true);
            });
        });

        describe('when there are no remaining choices', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.abilityChoices = [];
                this.result = this.window.continue();
            });

            it('should not prompt', function(this: Fixture) {
                expect(this.gameSpy.promptForSelect).not.toHaveBeenCalled();
            });

            it('should complete the prompt', function(this: Fixture) {
                expect(this.result).toBe(true);
            });
        });

        describe('when there are choices', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.gatherChoices.and.callFake(() => {
                    this.window.registerAbility(this.ability1Spy, this.eventSpy);
                    this.window.registerAbility(this.ability2Spy, this.eventSpy);
                    this.window.registerAbility(this.ability3Spy, this.eventSpy);
                });
            });

            describe('and all ability requirements have been met', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.result = this.window.continue();
                });

                it('should prompt the first player', function(this: Fixture) {
                    expect(this.gameSpy.promptForSelect).toHaveBeenCalledWith(this.player1Spy, jasmine.any(Object));
                });

                it('should continue to prompt', function(this: Fixture) {
                    expect(this.result).toBe(false);
                });
            });
        });
    });

    describe('chooseAbility()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.window.registerAbility(this.ability1Spy, this.eventSpy);
            this.window.registerAbility(this.ability2Spy, this.eventSpy);
            this.window.registerAbility(this.ability3Spy, this.eventSpy);
        });

        describe('when the player select a non-existent choice', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                expect(() => this.window.chooseAbility(undefined)).toThrowError(TypeError);
            });

            it('should not resolve an ability', function(this: Fixture) {
                expect(this.window.resolveAbility).not.toHaveBeenCalled();
            });
        });

        describe('when the player select a choice they do not own', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.promptPlayer(this.player1Spy);
                const properties = this.gameSpy.promptForSelect.calls.mostRecent().args[1];
                expect(() => properties.onSelect(this.player1Spy, this.abilityCard3)).toThrowError(TypeError);
            });

            it('should not resolve an ability', function(this: Fixture) {
                expect(this.window.resolveAbility).not.toHaveBeenCalled();
            });
        });

        describe('when the player selects a valid choice', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const choice = this.window.abilityChoices[1];
                this.window.chooseAbility(choice);
            });

            it('should resolve the ability', function(this: Fixture) {
                expect(this.window.resolveAbility).toHaveBeenCalledWith(this.ability2Spy, this.context2);
            });

            it('should rotate the order of players to allow the next player pick next', function(this: Fixture) {
                expect(this.window.players).toEqual([this.player2Spy, this.player1Spy]);
            });
        });
    });

    describe('pass()', function(this: Fixture) {
        it('should remove the current player from prompt order', function(this: Fixture) {
            this.window.players = [this.player1Spy, this.player2Spy];
            this.window.pass();
            expect(this.window.players).toEqual([this.player2Spy]);
        });
    });
});
