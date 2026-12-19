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
    gameSpy: WithSpies<Game, 'getFirstPlayer' | 'promptWithMenu' | 'resolveAbility'>;
    eventSpy: ReturnType<typeof eventSpy> & {name: string
    };
    window: WithSpies<TraitTriggeredAbilityWindow, 'gatherChoices' | 'resolveAbility'>;
    context1: WindowContext; context2: WindowContext; context3: WindowContext;
    abilityCard1: DrawCard; abilityCard2: DrawCard; abilityCard3: DrawCard;
    ability1Spy: ReturnType<typeof reaction>; ability2Spy: ReturnType<typeof reaction>; ability3Spy: ReturnType<typeof reaction>;
    result: boolean | undefined; choiceId: string;
}
import TraitTriggeredAbilityWindow = require('../../../server/game/gamesteps/TraitTriggeredAbilityWindow');

describe('TraitTriggeredAbilityWindow', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.player1Spy = spiedPlayer([]);
        this.player1Spy.name = 'player1';
        this.player2Spy = spiedPlayer([]);
        this.player1Spy.name = 'player1'; this.player1Spy.id = 'player1';
        this.player2Spy.name = 'player2'; this.player2Spy.id = 'player2';
        this.player2Spy.name = 'player2';

        this.gameSpy = spiedGame(['getFirstPlayer', 'promptWithMenu', 'resolveAbility']);
        this.gameSpy.getFirstPlayer.and.returnValue(this.player1Spy);

        this.eventSpy = Object.assign(eventSpy('event'), {name: 'custom'});
        this.eventSpy.attachedEvents = [];
        this.eventSpy.getConcurrentEvents.and.returnValue([this.eventSpy]);
        this.eventSpy.getPrimaryEvent.and.returnValue(this.eventSpy);

        this.window = spyMethods(new TraitTriggeredAbilityWindow(this.gameSpy, {
            event: this.eventSpy,
            abilityType: 'traitbeforereaction'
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
        describe('when there are no remaining choices', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.result = this.window.continue();
            });

            it('should not prompt', function(this: Fixture) {
                expect(this.gameSpy.promptWithMenu).not.toHaveBeenCalled();
            });

            it('should complete the prompt', function(this: Fixture) {
                expect(this.result).toBe(true);
            });
        });

        describe('when there is only 1 choice', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.gatherChoices.and.callFake(() => {
                    this.window.registerAbility(this.ability1Spy, this.eventSpy);
                });

                this.result = this.window.continue();
            });

            it('should resolve the ability', function(this: Fixture) {
                expect(this.window.resolveAbility).toHaveBeenCalledWith(this.ability1Spy, this.context1);
            });

            it('should not prompt', function(this: Fixture) {
                expect(this.gameSpy.promptWithMenu).not.toHaveBeenCalled();
            });

            it('should not complete the prompt', function(this: Fixture) {
                // The execution of the forced ability may raise additional
                // abilities in the same window. Thus, the prompt should be kept
                // open until there are 0 abilities left in the window.
                // e.g. At Prince Doran's Behest could be the only 'When Revealed'
                // ability, but itself could reveal another 'When Revealed'
                // ability in the same window.
                expect(this.result).toBe(false);
            });
        });

        describe('when there are multiple choices', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.gatherChoices.and.callFake(() => {
                    this.window.registerAbility(this.ability1Spy, this.eventSpy);
                    this.window.registerAbility(this.ability2Spy, this.eventSpy);
                    this.window.registerAbility(this.ability3Spy, this.eventSpy);
                });
                this.result = this.window.continue();
            });

            it('should prompt the first player for order of their traits', function(this: Fixture) {
                expect(this.gameSpy.promptWithMenu).toHaveBeenCalledWith(this.player1Spy, this.window, jasmine.objectContaining({
                    activePrompt: {
                        menuTitle: jasmine.any(String),
                        buttons: [
                            jasmine.objectContaining({ text: 'The Card', arg: jasmine.any(String), method: 'chooseAbility' }),
                            jasmine.objectContaining({ text: 'The Card 2', arg: jasmine.any(String), method: 'chooseAbility' })
                        ]
                    }
                }));
            });

            it('should continue to prompt', function(this: Fixture) {
                expect(this.result).toBe(false);
            });
        });
    });

    describe('chooseAbility()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.window.registerAbility(this.ability1Spy, this.eventSpy);
            this.choiceId = this.window.abilityChoices[0].id;
        });

        describe('when the player select a non-existent choice', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.chooseAbility(this.player1Spy, 'foo');
            });

            it('should not resolve an ability', function(this: Fixture) {
                expect(this.window.resolveAbility).not.toHaveBeenCalled();
            });
        });

        describe('when the player selects a valid choice', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.window.chooseAbility(this.player1Spy, this.choiceId);
            });

            it('should resolve the ability', function(this: Fixture) {
                expect(this.window.resolveAbility).toHaveBeenCalledWith(this.ability1Spy, this.context1);
            });
        });
    });
});
