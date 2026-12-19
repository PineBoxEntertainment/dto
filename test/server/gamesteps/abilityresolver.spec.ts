import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type {PlayTarget} from '../../../server/game/types/standardPlay.js';
import type {CostResolution} from '../../../server/game/types/resolution.js';
import CardAction = require('../../../server/game/cardaction.js');
import AbilityChoiceSelection = require('../../../server/game/AbilityChoiceSelection.js');
import ResolvedTargets = require('../../../server/game/gamesteps/ResolvedTargets.js');
import {game as gameFixture, player as playerFixture, card as cardFixture} from '../../helpers/fixtures.js';
import {actionContext} from '../../helpers/actionContext.js';
import {immediateEvent} from '../../helpers/immediateEvent.js';
import {spyMethods} from '../../helpers/spies.js';
import AbilityResolver = require('../../../server/game/gamesteps/abilityresolver.js');

function fixture() {
    const game = spyMethods(gameFixture(), ['addAlert', 'markActionAsTaken', 'popAbilityContext', 'pushAbilityContext',
        'raiseEvent', 'resolveEvent', 'reportError', 'checkWinCondition']);
    game.raiseEvent.and.callFake(immediateEvent);
    game.reportError.and.callFake((error: unknown) => {
        throw error;
    });
    spyOn(game.attachmentValidityCheck, 'enforceValidity');
    const player = spyMethods(playerFixture(game), ['moveCard']);
    const source = spyMethods(cardFixture(player), ['createSnapshot', 'getType', 'hasKeyword', 'resetAbilities']);
    const ability = spyMethods(new CardAction<PlayTarget, Player, Game, string, DrawCard>(game, source, {handler: () => true}),
        ['incrementLimit', 'isAction', 'isCardAbility', 'isPlayableActionAbility', 'needsChoosePlayer', 'outputMessage',
            'resolveCosts', 'payCosts', 'resolveTargets', 'executeHandler', 'playTypePlayed']);
    ability.isCardAbility.and.returnValue(true); ability.resolveCosts.and.returnValue([]);
    ability.resolveTargets.and.returnValue([]); ability.playTypePlayed.and.returnValue('noon');
    ability.options = {doNotMarkActionAsTaken: false};
    const targets = spyMethods(new ResolvedTargets<Record<string, PlayTarget>, Player>(), ['getTargets', 'hasTargets', 'setSelections', 'updateTargets']);
    targets.hasTargets.and.returnValue(true); targets.getTargets.and.returnValue([]);
    const context = Object.assign(actionContext(game, player, source), {foo: 'bar', targets});
    const resolver = new AbilityResolver<DrawCard, Player, Record<string, PlayTarget>, typeof context, typeof ability, Game>(game, ability, context);
    return {game, player, source, ability, context, resolver};
}
interface Fixture extends ReturnType<typeof fixture> {
    canPayResult: CostResolution; targetResult: AbilityChoiceSelection<PlayTarget, Player>;
    target: DrawCard; error: Error;
}
describe('AbilityResolver', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        Object.assign(this, fixture());
    });

    describe('continue()', function(this: Fixture) {
        describe('when the ability is an action', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.ability.isAction.and.returnValue(true);
                this.resolver.continue();
            });

            it('should mark that an action is being taken', function(this: Fixture) {
                expect(this.game.markActionAsTaken).toHaveBeenCalled();
            });
        });

        describe('when all costs can be paid', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.ability.resolveCosts.and.returnValue([{ resolved: true, value: true }, { resolved: true, value: true }]);
                this.resolver.continue();
            });

            it('should resolve targets', function(this: Fixture) {
                expect(this.ability.resolveTargets).toHaveBeenCalled();
            });

            it('should pay the costs', function(this: Fixture) {
                expect(this.ability.payCosts).toHaveBeenCalledWith(this.context, false);
            });

            it('should execute the handler', function(this: Fixture) {
                expect(this.ability.executeHandler).toHaveBeenCalledWith(this.context);
            });

            it('should not raise the onCardPlayed event', function(this: Fixture) {
                expect(this.game.raiseEvent).not.toHaveBeenCalledWith('onCardPlayed', jasmine.any(Object));
            });
        });

        describe('when the ability is a card ability', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.ability.resolveCosts.and.returnValue([{ resolved: true, value: true }, { resolved: true, value: true }]);
                this.ability.isPlayableActionAbility.and.returnValue(true);
                this.ability.isCardAbility.and.returnValue(true);
                this.resolver.continue();
            });

            it('should raise the onCardAbilityInitiated event', function(this: Fixture) {
                expect(this.game.raiseEvent).toHaveBeenCalledWith('onCardAbilityInitiated', { player: this.player, source: this.source, ability: this.ability, targets: [] }, jasmine.any(Function));
            });
        });

        describe('when the ability is not a card ability', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.ability.resolveCosts.and.returnValue([{ resolved: true, value: true }, { resolved: true, value: true }]);
                this.ability.isPlayableActionAbility.and.returnValue(true);
                this.ability.isCardAbility.and.returnValue(false);
                this.resolver.continue();
            });

            it('should not raise the onCardAbilityInitiated event', function(this: Fixture) {
                expect(this.game.raiseEvent).not.toHaveBeenCalledWith('onCardAbilityInitiated', jasmine.any(Object), jasmine.any(Function));
            });
        });

        describe('when the ability is an action being played', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.source.actionPlacementLocation = 'discard pile';
                this.source.location = 'being played';
                this.ability.resolveCosts.and.returnValue([{ resolved: true, value: true }, { resolved: true, value: true }]);
                this.ability.isPlayableActionAbility.and.returnValue(true);
            });

            it('should move the card to the specified action location', function(this: Fixture) {
                this.resolver.continue();
                expect(this.player.moveCard).toHaveBeenCalledWith(this.source, 'discard pile');
            });

            it('should raise the onCardPlayed event', function(this: Fixture) {
                this.resolver.continue();
                expect(this.game.resolveEvent).toHaveBeenCalledWith(jasmine.objectContaining({ name: 'onCardPlayed', card: this.source }));
            });

            describe('and the action is no longer in the "being played" state', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.source.location = 'play area';
                    this.resolver.continue();
                });

                it('should not move the card', function(this: Fixture) {
                    expect(this.player.moveCard).not.toHaveBeenCalled();
                });
            });
        });

        describe('when not all costs can be paid', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.ability.resolveCosts.and.returnValue([{ resolved: true, value: true }, { resolved: true, value: false }]);
                this.resolver.continue();
            });

            it('should resolve targets', function(this: Fixture) {
                expect(this.ability.resolveTargets).toHaveBeenCalled();
            });

            it('should not pay the costs', function(this: Fixture) {
                expect(this.ability.payCosts).not.toHaveBeenCalled();
            });

            it('should not execute the handler', function(this: Fixture) {
                expect(this.ability.executeHandler).not.toHaveBeenCalled();
            });
        });

        describe('when a cost cannot be immediately resolved', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.canPayResult = { resolved: false };
                this.ability.resolveCosts.and.returnValue([this.canPayResult]);
                this.resolver.continue();
            });

            it('should not pay the costs', function(this: Fixture) {
                expect(this.ability.payCosts).not.toHaveBeenCalled();
            });

            it('should not execute the handler', function(this: Fixture) {
                expect(this.ability.executeHandler).not.toHaveBeenCalled();
            });

            describe('when the costs have resolved', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.canPayResult.resolved = true;
                });

                describe('and the cost could be paid', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.canPayResult.value = true;
                        this.resolver.continue();
                    });

                    it('should pay the costs', function(this: Fixture) {
                        expect(this.ability.payCosts).toHaveBeenCalledWith(this.context, false);
                    });

                    it('should execute the handler', function(this: Fixture) {
                        expect(this.ability.executeHandler).toHaveBeenCalledWith(this.context);
                    });
                });

                describe('and the cost could not be paid', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.canPayResult.value = false;
                        this.resolver.continue();
                    });

                    it('should not pay the costs', function(this: Fixture) {
                        expect(this.ability.payCosts).not.toHaveBeenCalled();
                    });

                    it('should not execute the handler', function(this: Fixture) {
                        expect(this.ability.executeHandler).not.toHaveBeenCalled();
                    });
                });
            });
        });

        describe('when there are targets that need to be resolved', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.targetResult = new AbilityChoiceSelection<PlayTarget, Player>({name: 'foo', choosingPlayer: this.player, eligibleChoices: [], targetingType: 'choose'});
                this.ability.resolveTargets.and.returnValue([this.targetResult]);
                this.resolver.continue();
            });

            it('should not pay the costs yet', function(this: Fixture) {
                expect(this.ability.payCosts).not.toHaveBeenCalled();
            });

            it('should not execute the handler', function(this: Fixture) {
                expect(this.ability.executeHandler).not.toHaveBeenCalled();
            });

            describe('when the targets have resolved', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.targetResult.resolved = true;
                });

                describe('and the targets were chosen', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.target = cardFixture(this.player);
                        this.targetResult.value = this.target;
                    });

                    describe('and the target name is arbitrary', function(this: Fixture) {
                        beforeEach(function(this: Fixture) {
                            this.targetResult.name = 'foo';
                            this.context.targets.getTargets.and.returnValue([this.target]);
                            this.resolver.continue();
                        });

                        it('should set target selections', function(this: Fixture) {
                            expect(this.context.targets.setSelections).toHaveBeenCalledWith([jasmine.objectContaining({ name: 'foo', value: this.target })]);
                        });

                        it('should not add the target directly to context', function(this: Fixture) {
                            expect(this.context.target).toBeUndefined();
                        });

                        it('should execute the handler', function(this: Fixture) {
                            expect(this.ability.executeHandler).toHaveBeenCalledWith(this.context);
                        });

                        it('should raise the onCardAbilityInitiated event with appropriate targets', function(this: Fixture) {
                            expect(this.game.raiseEvent).toHaveBeenCalledWith('onCardAbilityInitiated', { player: this.player, source: this.source, ability: this.ability, targets: [this.target] }, jasmine.any(Function));
                        });
                    });

                    describe('and the target name is "target"', function(this: Fixture) {
                        beforeEach(function(this: Fixture) {
                            this.targetResult.name = 'target';
                            this.context.targets.defaultTarget = this.target;
                            this.resolver.continue();
                        });

                        it('should set target selections', function(this: Fixture) {
                            expect(this.context.targets.setSelections).toHaveBeenCalledWith([jasmine.objectContaining({ value: this.target })]);
                        });

                        it('should add the target directly to context', function(this: Fixture) {
                            expect(this.context.target).toBe(this.target);
                        });

                        it('should execute the handler', function(this: Fixture) {
                            expect(this.ability.executeHandler).toHaveBeenCalledWith(this.context);
                        });
                    });
                });

                describe('and the targets were not chosen', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.targetResult.cancelled = true;
                        this.resolver.continue();
                    });

                    it('should not execute the handler', function(this: Fixture) {
                        expect(this.ability.executeHandler).not.toHaveBeenCalled();
                    });

                    it('should add an alert', function(this: Fixture) {
                        expect(this.game.addAlert).toHaveBeenCalled();
                    });
                });
            });
        });

        describe('when an exception occurs', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.error = new Error('something bad');
                this.game.reportError.and.callFake(() => {});
                this.ability.resolveCosts.and.callFake(() => {
                    throw this.error;
                });
            });

            it('should not propagate the error', function(this: Fixture) {
                expect(() => this.resolver.continue()).not.toThrow();
            });

            it('should return true to complete the resolver pipeline', function(this: Fixture) {
                expect(this.resolver.continue()).toBe(true);
            });

            it('should report the error', function(this: Fixture) {
                this.resolver.continue();
                expect(this.game.reportError).toHaveBeenCalledWith(jasmine.any(Error));
            });

            describe('when the current ability context is for this ability', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    spyOnProperty(this.game, 'currentAbilityContext', 'get').and.returnValue(this.context);
                });

                it('should pop the current context', function(this: Fixture) {
                    this.resolver.continue();
                    expect(this.game.popAbilityContext).toHaveBeenCalled();
                });
            });
        });
    });
});
