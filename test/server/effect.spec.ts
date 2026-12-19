import {spyObject, type SpyMethods} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import type {EffectTarget, EffectSource, EffectProperties, EffectContext} from '../../server/game/types/effects.js';
interface Target extends EffectTarget {
    controller?: PlayerTarget;
    allowGameAction: jasmine.Spy;
    getGameElementType: jasmine.Spy;
    good?: boolean; bad?: boolean; target?: number;
}
type PlayerTarget = Target & SpyMethods<'equals'>;
type Source = EffectSource & SpyMethods<'getType' | 'isAnyBlank'> & {controller: PlayerTarget};
type Definition = SpyMethods<'apply' | 'unapply'> & {isStateDependent?: boolean; reapply?: jasmine.Spy};
type Properties = EffectProperties<Target, Source, object> & {match: jasmine.Spy; condition?: jasmine.Spy};
interface Fixture {
    gameSpy: object;
    sourceSpy: Source;
    effectDefinition: Definition;
    properties: Properties;
    allowGameProperties: EffectContext<Source, object>;
    effect: Effect<Target, Source, object>;
    matchingCard: Target;
    nonMatchingCard: Target;
    existingTarget: Target;
    target: Target;
    newTarget: Target;
    matchingTarget: Target;
    newTargets: Target[];
    player: PlayerTarget;
    anotherPlayer: PlayerTarget;
    gameTarget: Target;
    conditionSpy: jasmine.Spy;
}
import Effect = require('../../server/game/effect.js');

function createTarget(properties: Partial<Target> = {}): Target {
    const card: Target = {...spyObject('card', ['allowGameAction', 'getGameElementType']), controller: createPlayerTarget()};
    defined(card.controller).equals.and.returnValue(true);
    card.allowGameAction.and.returnValue(true);
    card.getGameElementType.and.returnValue('card');
    Object.assign(card, properties);
    return card;
}

function createPlayerTarget(properties: Partial<PlayerTarget> = {}): PlayerTarget {
    const player = spyObject('player', ['getGameElementType', 'equals', 'allowGameAction']);
    player.equals.and.callFake((p: unknown) => {
        return player === p;
    });
    player.getGameElementType.and.returnValue('player');
    Object.assign(player, properties);
    return player;
}

function resetEffectDefinitionCalls(effectDefinition: Definition) {
    effectDefinition.apply.calls.reset();
    effectDefinition.unapply.calls.reset();
}

describe('Effect', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = {};
        this.sourceSpy = {...spyObject('source', ['getType', 'isAnyBlank']), getGameElementType: () => 'card', uuid: 'source', facedown: false, location: 'play area', controller: createPlayerTarget()};
        this.effectDefinition = {
            apply: jasmine.createSpy('apply'),
            unapply: jasmine.createSpy('unapply')
        };
        this.properties = {
            match: jasmine.createSpy('match'),
            duration: 'persistent',
            effect: this.effectDefinition
        };

        this.allowGameProperties = {
            game: this.gameSpy,
            source: this.sourceSpy,
            player: this.sourceSpy.controller,
            ability: undefined,
            causedByPlayType: undefined,
            resolutionStage: 'effect'
        };
        this.properties.match.and.returnValue(true);

        this.effect = new Effect(this.gameSpy, this.sourceSpy, this.properties);
    });

    it('defaults to targeting play area', function(this: Fixture) {
        expect(this.effect.targetLocation).toEqual(['play area']);
    });

    describe('addTargets()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.matchingCard = createTarget({ good: true, location: 'play area' });
            this.nonMatchingCard = createTarget({ bad: true, location: 'play area' });

            this.properties.match.and.callFake((card: Target) => card === this.matchingCard);
        });

        describe('when the effect has a condition', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.active = true;
                this.properties.condition = jasmine.createSpy('condition');
                this.effect = new Effect(this.gameSpy, this.sourceSpy, this.properties);
            });

            describe('and the condition returns true', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    defined(this.properties.condition).and.returnValue(true);
                    this.effect.addTargets([this.nonMatchingCard, this.matchingCard]);
                });

                it('should add the matching cards to the target list', function(this: Fixture) {
                    expect(this.effect.targets).toContain(this.matchingCard);
                    expect(this.effect.targets).not.toContain(this.nonMatchingCard);
                });

                it('should apply the effect to the matching card', function(this: Fixture) {
                    expect(this.effectDefinition.apply).toHaveBeenCalledWith(this.matchingCard, this.allowGameProperties);
                    expect(this.effectDefinition.apply).not.toHaveBeenCalledWith(this.nonMatchingCard, jasmine.any(Object));
                });
            });

            describe('and the condition returns false', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.existingTarget = createTarget({target: 1});
                    this.effect.targets = [this.existingTarget];
                    defined(this.properties.condition).and.returnValue(false);
                    this.effect.addTargets([this.nonMatchingCard, this.matchingCard]);
                });

                it('should not add the matching cards to the target list', function(this: Fixture) {
                    expect(this.effect.targets).not.toContain(this.matchingCard);
                    expect(this.effect.targets).not.toContain(this.nonMatchingCard);
                });

                it('should not apply the effect to the matching card', function(this: Fixture) {
                    expect(this.effectDefinition.apply).not.toHaveBeenCalledWith(this.matchingCard, jasmine.any(Object));
                    expect(this.effectDefinition.apply).not.toHaveBeenCalledWith(this.nonMatchingCard, jasmine.any(Object));
                });
            });
        });

        describe('when the effect is active', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.active = true;
                this.effect.addTargets([this.nonMatchingCard, this.matchingCard]);
            });

            it('should add the matching cards to the target list', function(this: Fixture) {
                expect(this.effect.targets).toContain(this.matchingCard);
                expect(this.effect.targets).not.toContain(this.nonMatchingCard);
            });

            it('should apply the effect to the matching card', function(this: Fixture) {
                expect(this.effectDefinition.apply).toHaveBeenCalledWith(this.matchingCard, this.allowGameProperties);
                expect(this.effectDefinition.apply).not.toHaveBeenCalledWith(this.nonMatchingCard, jasmine.any(Object));
            });
        });

        describe('when the effect is inactive', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.active = false;
                this.effect.addTargets([this.nonMatchingCard, this.matchingCard]);
            });

            it('should not add the matching cards to the target list', function(this: Fixture) {
                expect(this.effect.targets).not.toContain(this.matchingCard);
            });

            it('should not apply the effect to the matching card', function(this: Fixture) {
                expect(this.effectDefinition.apply).not.toHaveBeenCalledWith(this.matchingCard, jasmine.any(Object));
            });
        });

        describe('when the target is already applied', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.targets.push(this.matchingCard);
                this.effect.addTargets([this.matchingCard]);
            });

            it('should not add the target again', function(this: Fixture) {
                expect(this.effect.targets).toEqual([this.matchingCard]);
            });
        });

        describe('when the effect target type is card', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.active = true;
                this.player = createPlayerTarget();
                this.anotherPlayer = createPlayerTarget();
                this.sourceSpy.controller = this.player;
                this.matchingCard.controller = this.player;
            });

            describe('when the source cannot apply an effect to the target', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.matchingCard.allowGameAction.and.returnValue(false);
                });

                it('should allow the target', function(this: Fixture) {
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).toContain(this.matchingCard);
                });

                it('should not apply to the target', function(this: Fixture) {
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.isAppliedTo(this.matchingCard)).toBe(false);
                });
            });

            describe('when the target controller is current', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.targetController = 'current';
                });

                it('should add targets controlled by source card controller', function(this: Fixture) {
                    this.matchingCard.controller = this.player;
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).toContain(this.matchingCard);
                });

                it('should reject targets controlled by an opponent', function(this: Fixture) {
                    this.matchingCard.controller = this.anotherPlayer;
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).not.toContain(this.matchingCard);
                });
            });

            describe('when the target controller is opponent', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.targetController = 'opponent';
                });

                it('should reject targets controlled by source card controller', function(this: Fixture) {
                    this.matchingCard.controller = this.player;
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).not.toContain(this.matchingCard);
                });

                it('should add targets controlled by a different controller', function(this: Fixture) {
                    this.matchingCard.controller = this.anotherPlayer;
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).toContain(this.matchingCard);
                });
            });

            describe('when the target controller is any', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.targetController = 'any';
                });

                it('should add targets controlled by source card controller', function(this: Fixture) {
                    this.matchingCard.controller = this.player;
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).toContain(this.matchingCard);
                });

                it('should add targets controlled by a different controller', function(this: Fixture) {
                    this.matchingCard.controller = this.anotherPlayer;
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).toContain(this.matchingCard);
                });
            });

            describe('when the target location is play area or active plot', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.targetLocation = ['play area', 'active plot'];
                });

                it('should add targets from play area', function(this: Fixture) {
                    this.matchingCard.location = 'play area';
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).toContain(this.matchingCard);
                });

                it('should add targets from active plot', function(this: Fixture) {
                    this.matchingCard.location = 'active plot';
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).toContain(this.matchingCard);
                });

                it('should reject targets from hand', function(this: Fixture) {
                    this.matchingCard.location = 'hand';
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).not.toContain(this.matchingCard);
                });
            });

            describe('when the target location is hand', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.targetLocation = ['hand'];
                });

                it('should reject targets from play area', function(this: Fixture) {
                    this.matchingCard.location = 'play area';
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).not.toContain(this.matchingCard);
                });

                it('should reject targets from active plot', function(this: Fixture) {
                    this.matchingCard.location = 'active plot';
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).not.toContain(this.matchingCard);
                });

                it('should add targets from hand', function(this: Fixture) {
                    this.matchingCard.location = 'hand';
                    this.effect.addTargets([this.matchingCard]);
                    expect(this.effect.targets).toContain(this.matchingCard);
                });
            });

            describe('when the match is a specific card', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.match = this.matchingCard;
                });

                describe('when the target location is play area or active plot', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.effect.targetLocation = ['play area', 'active plot'];
                    });

                    it('should add targets from play area', function(this: Fixture) {
                        this.matchingCard.location = 'play area';
                        this.effect.addTargets([this.matchingCard]);
                        expect(this.effect.targets).toContain(this.matchingCard);
                    });

                    it('should add targets from active plot', function(this: Fixture) {
                        this.matchingCard.location = 'active plot';
                        this.effect.addTargets([this.matchingCard]);
                        expect(this.effect.targets).toContain(this.matchingCard);
                    });

                    it('should reject targets from hand', function(this: Fixture) {
                        this.matchingCard.location = 'hand';
                        this.effect.addTargets([this.matchingCard]);
                        expect(this.effect.targets).not.toContain(this.matchingCard);
                    });
                });

                describe('when the target location is hand', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.effect.targetLocation = ['hand'];
                    });

                    it('should reject targets from play area', function(this: Fixture) {
                        this.matchingCard.location = 'play area';
                        this.effect.addTargets([this.matchingCard]);
                        expect(this.effect.targets).not.toContain(this.matchingCard);
                    });

                    it('should reject targets from active plot', function(this: Fixture) {
                        this.matchingCard.location = 'active plot';
                        this.effect.addTargets([this.matchingCard]);
                        expect(this.effect.targets).not.toContain(this.matchingCard);
                    });

                    it('should add targets from hand', function(this: Fixture) {
                        this.matchingCard.location = 'hand';
                        this.effect.addTargets([this.matchingCard]);
                        expect(this.effect.targets).toContain(this.matchingCard);
                    });
                });
            });
        });

        describe('when the effect target type is player', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.properties.match.and.returnValue(true);
                this.effect.targetType = 'player';
                this.effect.active = true;
                this.player = createPlayerTarget();
                this.anotherPlayer = createPlayerTarget();
                this.sourceSpy.controller = this.player;
            });

            describe('when the target controller is current', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.targetController = 'current';
                });

                it('should add the current player as a target', function(this: Fixture) {
                    this.effect.addTargets([this.player]);
                    expect(this.effect.targets).toContain(this.player);
                });

                it('should reject opponents as a target', function(this: Fixture) {
                    this.effect.addTargets([this.anotherPlayer]);
                    expect(this.effect.targets).not.toContain(this.anotherPlayer);
                });
            });

            describe('when the target controller is opponent', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.targetController = 'opponent';
                });

                it('should reject the current player as a target', function(this: Fixture) {
                    this.effect.addTargets([this.player]);
                    expect(this.effect.targets).not.toContain(this.player);
                });

                it('should add opponents as a target', function(this: Fixture) {
                    this.effect.addTargets([this.anotherPlayer]);
                    expect(this.effect.targets).toContain(this.anotherPlayer);
                });
            });

            describe('when the target controller is any', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.targetController = 'any';
                });

                it('should add the current player as a target', function(this: Fixture) {
                    this.effect.addTargets([this.player]);
                    expect(this.effect.targets).toContain(this.player);
                });

                it('should add opponents as a target', function(this: Fixture) {
                    this.effect.addTargets([this.anotherPlayer]);
                    expect(this.effect.targets).toContain(this.anotherPlayer);
                });
            });
        });

        describe('when the effect target type is game', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.properties.match.and.returnValue(true);
                this.effect.targetType = 'game';
                this.effect.active = true;
                this.gameTarget = jasmine.createSpyObj('game', ['getGameElementType']);
                this.gameTarget.getGameElementType.and.returnValue('game');
                this.player = createPlayerTarget();
                this.sourceSpy.controller = this.player;
            });

            it('should only add the game as a target', function(this: Fixture) {
                this.effect.addTargets([this.player, this.matchingCard, this.gameTarget]);

                expect(this.effect.targets).toContain(this.gameTarget);
                expect(this.effect.targets).not.toContain(this.player);
                expect(this.effect.targets).not.toContain(this.matchingCard);
            });
        });
    });

    describe('removeTarget()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.target = createTarget({ good: true, location: 'play area' });

            this.effect.addTargets([this.target]);
        });

        describe('when the card is not an existing target', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.removeTarget(createTarget());
            });

            it('should not unapply the effect', function(this: Fixture) {
                expect(this.effectDefinition.unapply).not.toHaveBeenCalled();
            });
        });

        describe('when the card is an existing target', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.removeTarget(this.target);
            });

            it('should remove the card from the target list', function(this: Fixture) {
                expect(this.effect.targets).not.toContain(this.target);
            });

            it('should unapply the effect', function(this: Fixture) {
                expect(this.effectDefinition.unapply).toHaveBeenCalledWith(this.target, this.allowGameProperties);
            });
        });
    });

    describe('setActive()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.target = createTarget({ target: 1, location: 'play area' });
            this.newTarget = createTarget({ target: 2, location: 'play area' });
        });

        describe('when the effect is active', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.active = true;
                this.effect.addTargets([this.target]);
                resetEffectDefinitionCalls(this.effectDefinition);
            });

            describe('and is set to inactive', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.setActive(false, [this.newTarget]);
                });

                it('should unapply the effect from existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).toHaveBeenCalledWith(this.target, this.allowGameProperties);
                });

                it('should not apply the effect to anything', function(this: Fixture) {
                    expect(this.effectDefinition.apply).not.toHaveBeenCalled();
                });

                it('should remove all old targets', function(this: Fixture) {
                    expect(this.effect.targets).not.toContain(this.target);
                });

                it('should not add new targets', function(this: Fixture) {
                    expect(this.effect.targets).not.toContain(this.newTarget);
                });
            });

            describe('and is set to active', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.setActive(true, [this.newTarget]);
                });

                it('should not unapply the effect from existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).not.toHaveBeenCalled();
                });

                it('should not apply the effect to anything', function(this: Fixture) {
                    expect(this.effectDefinition.apply).not.toHaveBeenCalled();
                });

                it('should not modify existing targets', function(this: Fixture) {
                    expect(this.effect.targets).toContain(this.target);
                });

                it('should not add new targets', function(this: Fixture) {
                    expect(this.effect.targets).not.toContain(this.newTarget);
                });
            });
        });

        describe('when the effect is inactive', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.active = false;
            });

            describe('and is set to inactive', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.setActive(false, [this.newTarget]);
                });

                it('should not unapply the effect', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).not.toHaveBeenCalled();
                });

                it('should not apply the effect', function(this: Fixture) {
                    expect(this.effectDefinition.apply).not.toHaveBeenCalled();
                });

                it('should not add new targets', function(this: Fixture) {
                    expect(this.effect.targets).not.toContain(this.newTarget);
                });
            });

            describe('and is set to active', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.setActive(true, [this.newTarget]);
                });

                it('should not unapply the effect', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).not.toHaveBeenCalled();
                });

                it('should apply the effect to new targets', function(this: Fixture) {
                    expect(this.effectDefinition.apply).toHaveBeenCalledWith(this.newTarget, this.allowGameProperties);
                });

                it('should add new targets', function(this: Fixture) {
                    expect(this.effect.targets).toContain(this.newTarget);
                });
            });
        });
    });

    describe('cancel()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.target = createTarget({ target: 1, location: 'play area' });
            this.effect.addTargets([this.target]);
            this.effect.cancel();
        });

        it('should unapply the effect from existing targets', function(this: Fixture) {
            expect(this.effectDefinition.unapply).toHaveBeenCalledWith(this.target, this.allowGameProperties);
        });

        it('should remove all targets', function(this: Fixture) {
            expect(this.effect.targets.length).toBe(0);
        });
    });

    describe('reapply()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.target = createTarget({ target: 1, location: 'play area' });
            this.newTarget = createTarget({ target: 2, location: 'play area' });
            this.effect.addTargets([this.target]);
            resetEffectDefinitionCalls(this.effectDefinition);
            this.newTargets = [this.target, this.newTarget];
        });

        describe('when the effect is neither state dependent nor conditional', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.isConditional = false;
                this.effectDefinition.isStateDependent = false;
            });

            describe('when the effect is inactive', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.active = false;

                    this.effect.reapply(this.newTargets);
                });

                it('should not unapply the effect from existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).not.toHaveBeenCalled();
                });

                it('should not apply the effect for new or existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.apply).not.toHaveBeenCalled();
                });
            });

            describe('when the effect is active', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.active = true;

                    this.effect.reapply(this.newTargets);
                });

                it('should not unapply the effect from existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).not.toHaveBeenCalled();
                });

                it('should not apply the effect for new or existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.apply).not.toHaveBeenCalled();
                });
            });
        });

        describe('when the effect is state dependent but not conditional', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.isConditional = false;
                this.effectDefinition.isStateDependent = true;
            });

            describe('when the effect is inactive', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.active = false;

                    this.effect.reapply(this.newTargets);
                });

                it('should not unapply the effect from existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).not.toHaveBeenCalled();
                });

                it('should not apply the effect for new or existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.apply).not.toHaveBeenCalled();
                });
            });

            describe('when the effect is active', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.active = true;
                });

                describe('and the effect has a reapply method', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.effectDefinition.reapply = jasmine.createSpy('reapply');
                        this.effect.reapply(this.newTargets);
                    });

                    it('should reapply the effect for existing targets', function(this: Fixture) {
                        expect(this.effectDefinition.reapply).toHaveBeenCalledWith(this.target, jasmine.any(Object));
                    });

                    it('should not unapply the effect for existing targets', function(this: Fixture) {
                        expect(this.effectDefinition.unapply).not.toHaveBeenCalledWith(this.target, jasmine.any(Object));
                    });

                    it('should not apply the effect for existing targets', function(this: Fixture) {
                        expect(this.effectDefinition.apply).not.toHaveBeenCalledWith(this.target, jasmine.any(Object));
                    });

                    it('should not apply the effect to new targets', function(this: Fixture) {
                        expect(this.effectDefinition.apply).not.toHaveBeenCalledWith(this.newTarget, jasmine.any(Object));
                    });
                });

                describe('and the effect does not have a reapply method', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.effect.reapply(this.newTargets);
                    });

                    it('should unapply the effect for existing targets', function(this: Fixture) {
                        expect(this.effectDefinition.unapply).toHaveBeenCalledWith(this.target, jasmine.any(Object));
                    });

                    it('should apply the effect for existing targets', function(this: Fixture) {
                        expect(this.effectDefinition.apply).toHaveBeenCalledWith(this.target, jasmine.any(Object));
                    });

                    it('should not apply the effect to new targets', function(this: Fixture) {
                        expect(this.effectDefinition.apply).not.toHaveBeenCalledWith(this.newTarget, jasmine.any(Object));
                    });
                });
            });
        });

        describe('when the effect is conditional', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effect.isConditional = true;
                this.conditionSpy = jasmine.createSpy('condition');
                this.effect.condition = this.conditionSpy;
            });

            describe('when the effect is inactive', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.active = false;

                    this.effect.reapply(this.newTargets);
                });

                it('should not unapply the effect from existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).not.toHaveBeenCalled();
                });

                it('should not apply the effect from existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.apply).not.toHaveBeenCalled();
                });
            });

            describe('when the condition is true', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.matchingTarget = createTarget({ target: 3, location: 'play area' });
                    this.effect.targets = [this.target, this.matchingTarget];
                    this.effect.active = true;
                    this.conditionSpy.and.returnValue(true);
                    this.properties.match.and.callFake((card: Target) => card !== this.target);
                    this.effect.reapply(this.newTargets);
                });

                it('should apply the effect to new targets', function(this: Fixture) {
                    expect(this.effectDefinition.apply).toHaveBeenCalledWith(this.newTarget, jasmine.any(Object));
                });

                it('should not unapply the effect from targets that still match', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).not.toHaveBeenCalledWith(this.matchingTarget, jasmine.any(Object));
                });

                it('should unapply the effect from targets that no longer match', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).toHaveBeenCalledWith(this.target, jasmine.any(Object));
                });

                it('should update the target list', function(this: Fixture) {
                    expect(this.effect.targets).toEqual([this.matchingTarget, this.newTarget]);
                });
            });

            describe('when the condition is false', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effect.targets = [this.target];
                    this.effect.active = true;
                    this.conditionSpy.and.returnValue(false);
                    this.effect.reapply(this.newTargets);
                });

                it('should unapply the effect from existing targets', function(this: Fixture) {
                    expect(this.effectDefinition.unapply).toHaveBeenCalledWith(this.target, jasmine.any(Object));
                });

                it('should not apply the effect to new targets', function(this: Fixture) {
                    expect(this.effectDefinition.apply).not.toHaveBeenCalled();
                });

                it('should clear the target list', function(this: Fixture) {
                    expect(this.effect.targets).toEqual([]);
                });
            });
        });
    });
});
