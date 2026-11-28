import {spiedGame, spiedCard, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {spyObject, type SpyMethods, type WithSpies} from '../helpers/spies.js';
import {actionContext} from '../helpers/actionContext.js';
import {defined} from '../helpers/assertions.js';
import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {StandardPlayContext, PlayTarget} from '../../server/game/types/standardPlay.js';
import type {TargetSelectPrompt} from '../../server/game/types/prompts.js';
type Target = AbilityTarget<PlayTarget, Player, StandardPlayContext, 'foo'>;
type Properties = ConstructorParameters<typeof AbilityTarget<PlayTarget, Player, StandardPlayContext, 'foo'>>[1] & {target: number};
interface Fixture {
    gameSpy: WithSpies<Game, 'addMessage' | 'getPlayersInFirstPlayerOrder' | 'promptForSelect' | 'queueSimpleStep'>;
    card1: WithSpies<DrawCard, 'allowGameAction' | 'getType'>;
    card2: WithSpies<DrawCard, 'allowGameAction' | 'getType'>;
    player: Player;
    player2: Player;
    source: DrawCard;
    abilityMessagesSpy: SpyMethods<'outputNoneSelected' | 'outputSelected' | 'outputSkipped' | 'outputUnable'>;
    context: StandardPlayContext;
    cardCondition: jasmine.Spy;
    properties: Properties;
    selectPromptProperties: object;
    target: Target;
    result: ReturnType<Target['resolve']>[number];
    lastPromptProperties: TargetSelectPrompt<PlayTarget, Player, StandardPlayContext>;
}
import AbilityTarget = require('../../server/game/AbilityTarget.js');

describe('AbilityTarget', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['addMessage', 'getPlayersInFirstPlayerOrder', 'promptForSelect', 'queueSimpleStep']);
        this.gameSpy.queueSimpleStep.and.callFake((func: () => unknown) => func());
        this.card1 = spiedCard(['allowGameAction', 'getType']);
        this.card1.allowGameAction.and.returnValue(true);
        this.card1.getType.and.returnValue('dude');
        this.card2 = spiedCard(['allowGameAction', 'getType']);
        this.card2.allowGameAction.and.returnValue(true);
        this.card2.getType.and.returnValue('deed');
        this.gameSpy.allCards = [this.card1, this.card2];
        this.player = playerFixture(this.gameSpy);
        this.source = cardFixture(this.player);

        this.abilityMessagesSpy = spyObject('abilityMessages', ['outputNoneSelected', 'outputSelected', 'outputSkipped', 'outputUnable']);

        this.context = actionContext(this.gameSpy, this.player, this.source);

        this.cardCondition = jasmine.createSpy('cardCondition');
        this.properties = {
            target: 1,
            cardCondition: this.cardCondition,
            messages: this.abilityMessagesSpy
        };
        this.selectPromptProperties = {
            activePromptTitle: undefined,
            source: this.source,
            target: 1,
            onSelect: jasmine.any(Function),
            onCancel: jasmine.any(Function),
            selector: jasmine.any(Object),
            context: this.context,
            autoSelect: false,
            additionalButtons: [],
            onMenuCommand: jasmine.any(Function)
        };
    });

    describe('a normal target', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.target = new AbilityTarget<PlayTarget, Player, StandardPlayContext, 'foo'>('foo', this.properties);
        });

        describe('canResolve()', function(this: Fixture) {
            describe('when there is at least 1 matching card', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardCondition.and.callFake((card: PlayTarget) => card === this.card2);
                });

                it('should return true', function(this: Fixture) {
                    expect(this.target.canResolve(this.context)).toBe(true);
                });
            });

            describe('when there are no matching cards', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardCondition.and.returnValue(false);
                });

                it('should return false', function(this: Fixture) {
                    expect(this.target.canResolve(this.context)).toBe(false);
                });
            });
        });

        describe('resolve()', function(this: Fixture) {
            it('should return an array of pending target result', function(this: Fixture) {
                expect<unknown[]>(this.target.resolve(this.context)).toEqual([
                    jasmine.objectContaining({ resolved: false, name: 'foo', value: null, choosingPlayer: this.player, eligibleChoices: [] })
                ]);
            });

            it('should prompt the player to select the target', function(this: Fixture) {
                this.target.resolve(this.context);
                expect(this.gameSpy.promptForSelect).toHaveBeenCalledWith(this.player, this.selectPromptProperties);
            });

            describe('the select prompt', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.result = defined(this.target.resolve(this.context)[0]);
                    const call = this.gameSpy.promptForSelect.calls.mostRecent();
                    this.lastPromptProperties = call.args[1];
                });

                describe('when a card is selected', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.lastPromptProperties.onSelect(this.player, this.card1);
                    });

                    it('should resolve the result', function(this: Fixture) {
                        expect(this.result.resolved).toBe(true);
                    });

                    it('should set the result value', function(this: Fixture) {
                        expect(this.result.value).toBe(this.card1);
                    });

                    it('should print the selection message', function(this: Fixture) {
                        expect(this.abilityMessagesSpy.outputSelected).toHaveBeenCalledWith(this.gameSpy, this.context);
                    });
                });

                describe('when no card is selected', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.lastPromptProperties.onSelect(this.player, null);
                    });

                    it('should resolve the result', function(this: Fixture) {
                        expect(this.result.resolved).toBe(true);
                    });

                    it('should set the result value', function(this: Fixture) {
                        expect(this.result.value).toBe(null);
                    });

                    it('should print the none selected message', function(this: Fixture) {
                        expect(this.abilityMessagesSpy.outputNoneSelected).toHaveBeenCalledWith(this.gameSpy, this.context);
                    });
                });

                describe('when an empty list of cards is selected', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.lastPromptProperties.onSelect(this.player, []);
                    });

                    it('should resolve the result', function(this: Fixture) {
                        expect(this.result.resolved).toBe(true);
                    });

                    it('should set the result value', function(this: Fixture) {
                        expect(this.result.value).toEqual([]);
                    });

                    it('should print the none selected message', function(this: Fixture) {
                        expect(this.abilityMessagesSpy.outputNoneSelected).toHaveBeenCalledWith(this.gameSpy, this.context);
                    });
                });

                describe('when the prompt is cancelled', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.lastPromptProperties.onCancel();
                    });

                    it('should resolve the result', function(this: Fixture) {
                        expect(this.result.resolved).toBe(true);
                    });

                    it('should cancel the result', function(this: Fixture) {
                        expect(this.result.cancelled).toBe(true);
                    });

                    it('should not set the result value', function(this: Fixture) {
                        expect(this.result.value).toBeFalsy();
                    });
                });
            });
        });
    });

    describe('with the ifAble flag', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.properties.ifAble = true;
            this.target = new AbilityTarget<PlayTarget, Player, StandardPlayContext, 'foo'>('foo', this.properties);
        });

        describe('canResolve()', function(this: Fixture) {
            it('returns true even with no matching cards', function(this: Fixture) {
                this.cardCondition.and.returnValue(false);

                expect(this.target.canResolve(this.context)).toBe(true);
            });
        });

        describe('resolve()', function(this: Fixture) {
            describe('when there are no eligible targets', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardCondition.and.returnValue(false);
                    this.target.resolve(this.context);
                });

                it('does not prompt the player', function(this: Fixture) {
                    expect(this.gameSpy.promptForSelect).not.toHaveBeenCalled();
                });

                it('should print the unable message', function(this: Fixture) {
                    expect(this.abilityMessagesSpy.outputUnable).toHaveBeenCalledWith(this.gameSpy, this.context);
                });
            });

            describe('when there are eligible targets', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardCondition.and.returnValue(true);
                });

                it('prompts the player to select the target', function(this: Fixture) {
                    this.target.resolve(this.context);
                    expect(this.gameSpy.promptForSelect).toHaveBeenCalledWith(this.player, jasmine.objectContaining({ source: this.source, target: 1, onSelect: jasmine.any(Function), onCancel: jasmine.any(Function), selector: jasmine.any(Object), context: this.context }));
                });
            });

            describe('the select prompt', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardCondition.and.returnValue(true);
                    this.result = defined(this.target.resolve(this.context)[0]);
                    const call = this.gameSpy.promptForSelect.calls.mostRecent();
                    this.lastPromptProperties = call.args[1];
                });

                describe('when a card is selected', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.lastPromptProperties.onSelect(this.player, this.card1);
                    });

                    it('should resolve the result', function(this: Fixture) {
                        expect(this.result.resolved).toBe(true);
                    });

                    it('should set the result value', function(this: Fixture) {
                        expect(this.result.value).toBe(this.card1);
                    });

                    it('should print the selection message', function(this: Fixture) {
                        expect(this.abilityMessagesSpy.outputSelected).toHaveBeenCalledWith(this.gameSpy, this.context);
                    });
                });

                describe('when the prompt is cancelled', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.lastPromptProperties.onCancel();
                    });

                    it('should resolve the result', function(this: Fixture) {
                        expect(this.result.resolved).toBe(true);
                    });

                    it('should not cancel the result', function(this: Fixture) {
                        expect(this.result.cancelled).toBe(false);
                    });

                    it('should not set the result value', function(this: Fixture) {
                        expect(this.result.value).toBeFalsy();
                    });
                });
            });
        });
    });

    describe('an each-player target', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player2 = playerFixture(this.gameSpy, 'Opponent');
            this.gameSpy.getPlayersInFirstPlayerOrder.and.returnValue([this.player, this.player2]);
            this.properties.choosingPlayer = 'each';
            this.target = new AbilityTarget<PlayTarget, Player, StandardPlayContext, 'foo'>('foo', this.properties);
        });

        describe('canResolve()', function(this: Fixture) {
            describe('when all players have eligible cards', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardCondition.and.returnValue(true);
                });

                it('returns true', function(this: Fixture) {
                    expect(this.target.canResolve(this.context)).toBe(true);
                });

                it('checks the card condition for all players', function(this: Fixture) {
                    // Had to keep track of the players as it was called because
                    // this mutates the context object and Jasmine only knows
                    // to check the final value, not the value when called.
                    const choosingPlayers: (Player | undefined)[] = [];
                    this.cardCondition.and.callFake((_card: PlayTarget, context: StandardPlayContext) => {
                        choosingPlayers.push(context.choosingPlayer);
                        return true;
                    });

                    this.target.canResolve(this.context);

                    expect(choosingPlayers).toEqual([this.player, this.player2]);
                });
            });

            describe('when any player does not have eligible cards', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cardCondition.and.callFake((_card: PlayTarget, context: StandardPlayContext) => context.choosingPlayer === this.player2);
                });

                it('returns false', function(this: Fixture) {
                    expect(this.target.canResolve(this.context)).toBe(false);
                });
            });
        });

        describe('resolve()', function(this: Fixture) {
            it('should return an array of pending target results for each player', function(this: Fixture) {
                expect<unknown[]>(this.target.resolve(this.context)).toEqual([
                    jasmine.objectContaining({ resolved: false, name: 'foo', value: null, choosingPlayer: this.player, eligibleChoices: [] }),
                    jasmine.objectContaining({ resolved: false, name: 'foo', value: null, choosingPlayer: this.player2, eligibleChoices: [] })
                ]);
            });

            it('should prompt each player to select the target', function(this: Fixture) {
                this.target.resolve(this.context);
                expect(this.gameSpy.promptForSelect).toHaveBeenCalledWith(this.player, this.selectPromptProperties);
                expect(this.gameSpy.promptForSelect).toHaveBeenCalledWith(this.player2, this.selectPromptProperties);
            });
        });
    });
});
