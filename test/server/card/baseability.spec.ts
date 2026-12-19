import {spiedGame, spiedCard, player as playerFixture, card as cardFixture} from '../../helpers/fixtures.js';
import {spyObject, type SpyMethods, type WithSpies} from '../../helpers/spies.js';
import {actionContext} from '../../helpers/actionContext.js';
import {defined} from '../../helpers/assertions.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type {StandardPlayContext, PlayTarget} from '../../../server/game/types/standardPlay.js';
import type {TargetProperties, TargetSelectPrompt} from '../../../server/game/types/prompts.js';
type Ability = BaseAbility<PlayTarget, Player, StandardPlayContext>;
type Properties = ConstructorParameters<typeof BaseAbility<PlayTarget, Player, StandardPlayContext>>[0];
type Target = TargetProperties<PlayTarget, Player, StandardPlayContext> & {target?: number};
type Cost = SpyMethods<'canPay' | 'pay'>;
interface Fixture {
    properties: Properties;
    gameSpy: WithSpies<Game, 'popAbilityContext' | 'pushAbilityContext' | 'queueSimpleStep' | 'promptForSelect' | 'addAlert'>;
    ability: Ability;
    cost: Cost;
    cost1: Cost;
    cost2: Cost;
    target: Target;
    target1: Target;
    target2: Target;
    context: StandardPlayContext;
    noResolveCost: Cost;
    resolveCost: Cost & SpyMethods<'resolve'>;
    results: ReturnType<Ability['resolveCosts']>;
    cardCondition: jasmine.Spy;
    card1: WithSpies<DrawCard, 'allowGameAction' | 'getType'>;
    card2: WithSpies<DrawCard, 'allowGameAction' | 'getType'>;
    player: Player;
    source: DrawCard;
    chosenCard: DrawCard;
    lastResult: ReturnType<Ability['resolveTargets']>[number];
    lastPromptProperties: TargetSelectPrompt<PlayTarget, Player, StandardPlayContext>;
}
import BaseAbility = require('../../../server/game/baseability.js');

describe('BaseAbility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.properties = {};
        this.gameSpy = spiedGame(['popAbilityContext', 'pushAbilityContext', 'queueSimpleStep', 'promptForSelect', 'addAlert']);
    });

    describe('constructor', function(this: Fixture) {
        describe('cost', function(this: Fixture) {
            describe('when no cost is passed', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    delete this.properties.cost;
                    this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);
                });

                it('should set cost to be empty array', function(this: Fixture) {
                    expect(this.ability.cost).toEqual([]);
                });
            });

            describe('when a single cost is passed', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cost = spyObject('cost1', ['canPay', 'pay']);
                    this.properties.cost = this.cost;
                    this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);
                });

                it('should set cost to be an array with the cost', function(this: Fixture) {
                    expect(this.ability.cost).toEqual([this.cost]);
                });
            });

            describe('when multiple costs are passed', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.cost1 = spyObject('cost1', ['canPay', 'pay']);
                    this.cost2 = spyObject('cost2', ['canPay', 'pay']);
                    this.properties.cost = [this.cost1, this.cost2];
                    this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);
                });

                it('should set cost to be the array', function(this: Fixture) {
                    expect(this.ability.cost).toEqual([this.cost1, this.cost2]);
                });
            });
        });

        describe('targets', function(this: Fixture) {
            describe('when no target is passed', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    delete this.properties.target;
                    delete this.properties.targets;
                    this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);
                });

                it('should set cost to be empty object', function(this: Fixture) {
                    expect(this.ability.targets).toEqual([]);
                });
            });

            describe('when a single target is passed using target', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.target = {cardCondition: () => true};
                    this.properties.target = this.target;
                    this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);
                });

                it('should set the target sub-property of targets', function(this: Fixture) {
                    expect(this.ability.targets.map(target => target.name)).toEqual(['target']);
                });
            });

            describe('when targets are passed using targets', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.target1 = {cardCondition: () => true};
                    this.target2 = {cardCondition: () => true};
                    this.properties.targets = { toKill: this.target1, toSave: this.target2 };
                    this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);
                });

                it('should set all targets', function(this: Fixture) {
                    expect(this.ability.targets.map(target => target.name)).toEqual(['toKill', 'toSave']);
                });
            });
        });
    });

    describe('canPayCosts()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.cost1 = spyObject('cost1', ['canPay', 'pay']);
            this.cost2 = spyObject('cost1', ['canPay', 'pay']);
            this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);
            this.ability.cost = [this.cost1, this.cost2];
            this.context = actionContext(this.gameSpy);
        });

        describe('when all costs can be paid', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cost1.canPay.and.returnValue(true);
                this.cost2.canPay.and.returnValue(true);
            });

            it('should call canPay with the context object', function(this: Fixture) {
                this.ability.canPayCosts(this.context);
                expect(this.cost1.canPay).toHaveBeenCalledWith(this.context);
                expect(this.cost2.canPay).toHaveBeenCalledWith(this.context);
            });

            it('should return true', function(this: Fixture) {
                expect(this.ability.canPayCosts(this.context)).toBe(true);
            });
        });

        describe('when any cost cannot be paid', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cost1.canPay.and.returnValue(true);
                this.cost2.canPay.and.returnValue(false);
            });

            it('should return false', function(this: Fixture) {
                expect(this.ability.canPayCosts(this.context)).toBe(false);
            });
        });
    });

    describe('resolveCosts()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.noResolveCost = spyObject('cost1', ['canPay', 'pay']);
            this.resolveCost = spyObject('cost2', ['canPay', 'pay', 'resolve']);
            this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);

            this.context = actionContext(this.gameSpy);
        });

        describe('when the cost does not have a resolve method', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.ability.cost = [this.noResolveCost];
                this.noResolveCost.canPay.and.returnValue('value1');

                this.results = this.ability.resolveCosts(this.context);
            });

            it('should call canPay on the cost', function(this: Fixture) {
                expect(this.noResolveCost.canPay).toHaveBeenCalledWith(this.context);
            });

            it('should return the cost in resolved format', function(this: Fixture) {
                expect(this.results).toEqual([{ resolved: true, value: 'value1' }]);
            });
        });

        describe('when the cost has a resolve method', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.ability.cost = [this.resolveCost];
                this.resolveCost.resolve.and.returnValue({ resolved: false });

                this.results = this.ability.resolveCosts(this.context);
            });

            it('should not call canPay on the cost', function(this: Fixture) {
                expect(this.resolveCost.canPay).not.toHaveBeenCalled();
            });

            it('should call resolve on the cost', function(this: Fixture) {
                expect(this.resolveCost.resolve).toHaveBeenCalledWith(this.context);
            });

            it('should return the result of resolve', function(this: Fixture) {
                expect(this.results).toEqual([{ resolved: false }]);
            });
        });
    });

    describe('payCosts()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.cost1 = spyObject('cost1', ['canPay', 'pay']);
            this.cost2 = spyObject('cost1', ['canPay', 'pay']);
            this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);
            this.ability.cost = [this.cost1, this.cost2];
            this.context = actionContext(this.gameSpy);
        });

        it('should call pay with the context object', function(this: Fixture) {
            this.ability.payCosts(this.context);
            expect(this.cost1.pay).toHaveBeenCalledWith(this.context);
            expect(this.cost2.pay).toHaveBeenCalledWith(this.context);
        });
    });

    describe('canResolveTargets()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.cardCondition = jasmine.createSpy('cardCondition');
            this.properties.target = { cardCondition: this.cardCondition };
            this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);

            this.card1 = spiedCard(['allowGameAction', 'getType']);
            this.card1.allowGameAction.and.returnValue(true);
            this.card1.getType.and.returnValue('dude');
            this.card2 = spiedCard(['allowGameAction', 'getType']);
            this.card2.allowGameAction.and.returnValue(true);
            this.card2.getType.and.returnValue('deed');
            this.gameSpy.allCards = [this.card1, this.card2];
            this.context = actionContext(this.gameSpy);
        });

        describe('when there is at least 1 matching card', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardCondition.and.callFake((card: PlayTarget) => card === this.card2);
            });

            it('should return true', function(this: Fixture) {
                expect(this.ability.canResolveTargets(this.context)).toBe(true);
            });
        });

        describe('when there are no matching cards', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardCondition.and.returnValue(false);
            });

            it('should return false', function(this: Fixture) {
                expect(this.ability.canResolveTargets(this.context)).toBe(false);
            });
        });
    });

    describe('resolveTargets()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.gameSpy = spiedGame(['popAbilityContext', 'pushAbilityContext', 'queueSimpleStep', 'promptForSelect', 'addAlert']);
            this.gameSpy.queueSimpleStep.and.callFake((func: () => unknown) => func());
            this.gameSpy.allCards = [];
            this.player = playerFixture(this.gameSpy);
            this.source = cardFixture(this.player);
            this.chosenCard = cardFixture(this.player);

            this.target1 = { target: 1 };
            this.target2 = { target: 2 };

            this.properties.targets = { target1: this.target1, target2: this.target2 };
            this.ability = new BaseAbility<PlayTarget, Player, StandardPlayContext>(this.properties);

            this.context = actionContext(this.gameSpy, this.player, this.source);
        });

        it('should return target results for each target', function(this: Fixture) {
            expect(this.ability.resolveTargets(this.context).map(result => ({resolved: result.resolved, name: result.name, value: result.value}))).toEqual([{resolved: false, name: 'target1', value: null}, {resolved: false, name: 'target2', value: null}]);
        });

        it('should prompt the player to select each target', function(this: Fixture) {
            this.ability.resolveTargets(this.context);
            expect(this.gameSpy.promptForSelect).toHaveBeenCalledWith(this.player, jasmine.objectContaining({ source: this.source, target: 1, onSelect: jasmine.any(Function), onCancel: jasmine.any(Function), selector: jasmine.any(Object), context: this.context }));
            expect(this.gameSpy.promptForSelect).toHaveBeenCalledWith(this.player, jasmine.objectContaining({ source: this.source, target: 2, onSelect: jasmine.any(Function), onCancel: jasmine.any(Function), selector: jasmine.any(Object), context: this.context }));
        });

        describe('the select prompt', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                const results = this.ability.resolveTargets(this.context);
                this.lastResult = defined(results[1]);
                const call = this.gameSpy.promptForSelect.calls.mostRecent();
                this.lastPromptProperties = call.args[1];
            });

            describe('when a card is selected', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.lastPromptProperties.onSelect(this.player, this.chosenCard);
                });

                it('should resolve the result', function(this: Fixture) {
                    expect(this.lastResult.resolved).toBe(true);
                });

                it('should set the result value', function(this: Fixture) {
                    expect(this.lastResult.value).toBe(this.chosenCard);
                });
            });

            describe('when the prompt is cancelled', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.lastPromptProperties.onCancel();
                });

                it('should resolve the result', function(this: Fixture) {
                    expect(this.lastResult.resolved).toBe(true);
                });

                it('should not set the result value', function(this: Fixture) {
                    expect(this.lastResult.value).toBeFalsy();
                });
            });
        });
    });
});
