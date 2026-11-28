import {spiedGame, card as cardFixture, player as playerFixture} from '../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../helpers/spies.js';
import Effect = require('../../server/game/effect.js');
import type {EffectTarget, DurationHandler, DurationEvent} from '../../server/game/types/effects.js';
import type DrawCard from '../../server/game/drawcard.js';
import type Player from '../../server/game/player.js';
import type Game from '../../server/game/game.js';
function effectFixture(game: Game) {
    return spyMethods(new Effect<EffectTarget, DrawCard, Game>(game, cardFixture(), {duration: 'persistent', effect: {apply() {}, unapply() {}}}),
        ['addTargets', 'clearInvalidTargets', 'hasEnded', 'isInActiveLocation', 'reapply', 'removeTarget', 'cancel', 'setActive', 'updateAppliedTargets']);
}
interface Fixture {
    playAreaCard: DrawCard;
    handCard: DrawCard;
    discardedCard: DrawCard;
    drawCard: DrawCard;
    deadCard: DrawCard;
    drawHandCard: DrawCard;
    gameSpy: WithSpies<Game, 'on' | 'removeListener' | 'getPlayers' | 'queueSimpleStep'>;
    effectSpy: ReturnType<typeof effectFixture>;
    effectSpy2: ReturnType<typeof effectFixture>;
    engine: EffectEngine<Game>;
    player: Player;
    cardBeingToggled: DrawCard;
    handler: DurationHandler;
    event: DurationEvent;
    listener: jasmine.Spy;
}
import EffectEngine = require('../../server/game/effectengine.js');

describe('EffectEngine', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.playAreaCard = cardFixture();
        this.playAreaCard.location = 'play area';
        this.handCard = cardFixture();
        this.handCard.location = 'hand';
        this.discardedCard = cardFixture();
        this.discardedCard.location = 'discard pile';
        this.drawCard = cardFixture();
        this.drawCard.location = 'draw deck';
        this.deadCard = cardFixture();
        this.deadCard.location = 'dead pile';
        this.drawHandCard = cardFixture();
        this.drawHandCard.location = 'draw hand';

        this.gameSpy = spiedGame(['on', 'removeListener', 'getPlayers', 'queueSimpleStep']);
        this.gameSpy.getPlayers.and.returnValue([]);
        this.gameSpy.queueSimpleStep.and.callFake((func: () => unknown) => func());
        this.gameSpy.allCards = [this.handCard, this.playAreaCard, this.discardedCard, this.drawCard, this.deadCard, this.drawHandCard];

        this.effectSpy = effectFixture(this.gameSpy);
        this.effectSpy.isInActiveLocation.and.returnValue(true);
        this.effectSpy.targetLocation = ['play area'];

        this.engine = new EffectEngine<Game>(this.gameSpy);
    });

    describe('add()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.engine.add(this.effectSpy);
        });

        it('should adds the effect to the list', function(this: Fixture) {
            expect(this.engine.effects).toContain(this.effectSpy);
        });

        it('should add existing valid targets to the effect', function(this: Fixture) {
            expect(this.effectSpy.addTargets).toHaveBeenCalledWith(jasmine.arrayContaining([this.handCard, this.playAreaCard, this.discardedCard, this.gameSpy]));
        });

        describe('when the effect has custom duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'custom';
                this.effectSpy.until = {
                    foo: () => true,
                    bar: () => true
                };
                this.engine.add(this.effectSpy);
            });

            it('should register event handlers for the until listeners', function(this: Fixture) {
                expect(this.gameSpy.on).toHaveBeenCalledWith('foo', jasmine.any(Function));
                expect(this.gameSpy.on).toHaveBeenCalledWith('bar', jasmine.any(Function));
            });
        });
    });

    describe('getTargets()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.player = playerFixture();
            this.gameSpy.getPlayers.and.returnValue([this.player]);
        });

        it('should include player objects', function(this: Fixture) {
            expect(this.engine.getTargets()).toContain(this.player);
        });

        it('should include the game object', function(this: Fixture) {
            expect(this.engine.getTargets()).toContain(this.gameSpy);
        });
    });

    describe('reapplyStateDependentEffects()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.engine.effects = [this.effectSpy];
        });

        describe('when an effect is state dependent', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.isStateDependent = true;
                this.engine.reapplyStateDependentEffects();
            });

            it('should reapply valid targets', function(this: Fixture) {
                expect(this.effectSpy.reapply).toHaveBeenCalledWith(jasmine.arrayContaining([this.handCard, this.playAreaCard, this.discardedCard, this.gameSpy]));
            });
        });

        describe('when an effect is state dependent but it has ended', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.isStateDependent = true;
                this.effectSpy.hasEnded.and.returnValue(true);
                this.engine.reapplyStateDependentEffects();
            });

            it('should cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).toHaveBeenCalled();
            });

            it('should remove the effect', function(this: Fixture) {
                expect(this.engine.effects).not.toContain(this.effectSpy);
            });
        });

        describe('when an effect is not state dependent', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.isStateDependent = false;
                this.engine.reapplyStateDependentEffects();
            });

            it('should not reapply valid targets', function(this: Fixture) {
                expect(this.effectSpy.reapply).not.toHaveBeenCalled();
            });
        });
    });

    describe('onCardBlankToggled()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.engine.effects = [this.effectSpy];
            this.cardBeingToggled = cardFixture();
        });

        describe('when an effect has persistent duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'persistent';
            });

            describe('and the card being blanked is the source for an effect', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effectSpy.source = this.cardBeingToggled;
                    this.engine.onCardBlankToggled({ card: this.cardBeingToggled, isBlank: false });
                });

                it('should set the active value for the effect along with cards to target', function(this: Fixture) {
                    expect(this.effectSpy.setActive).toHaveBeenCalledWith(true, jasmine.arrayContaining([this.handCard, this.playAreaCard, this.discardedCard, this.gameSpy]));
                });
            });

            describe('and the card being blanked is not the source for an effect', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effectSpy.source = cardFixture();
                    this.engine.onCardBlankToggled({ card: this.cardBeingToggled, isBlank: false });
                });

                it('should not set the active value for the effect', function(this: Fixture) {
                    expect(this.effectSpy.setActive).not.toHaveBeenCalled();
                });
            });
        });

        describe('when an effect has a non-persistent duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'untilEndOfShootoutPhase';
            });

            describe('and the card being blanked is the source for an effect', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effectSpy.source = this.cardBeingToggled;
                    this.engine.onCardBlankToggled({ card: this.cardBeingToggled, isBlank: false });
                });

                it('should not set the active value for the effect', function(this: Fixture) {
                    expect(this.effectSpy.setActive).not.toHaveBeenCalled();
                });
            });

            describe('and the card being blanked is not the source for an effect', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.effectSpy.source = cardFixture();
                    this.engine.onCardBlankToggled({ card: this.cardBeingToggled, isBlank: false });
                });

                it('should not set the active value for the effect', function(this: Fixture) {
                    expect(this.effectSpy.setActive).not.toHaveBeenCalled();
                });
            });
        });
    });

    describe('onShootoutRoundFinished()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.engine.effects = [this.effectSpy];
        });

        describe('when an effect has untilEndOfShootoutRound duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'untilEndOfShootoutRound';
                this.engine.onShootoutRoundFinished();
            });

            it('should cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).toHaveBeenCalled();
            });

            it('should remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).not.toContain(this.effectSpy);
            });
        });

        describe('when an effect has a non-untilEndOfShootoutRound duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'persistent';
                this.engine.onShootoutRoundFinished();
            });

            it('should not cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).not.toHaveBeenCalled();
            });

            it('should not remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).toContain(this.effectSpy);
            });
        });
    });

    describe('onShootoutPhaseFinished()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.engine.effects = [this.effectSpy];
        });

        describe('when an effect has untilEndOfShootoutPhase duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'untilEndOfShootoutPhase';
                this.engine.onShootoutPhaseFinished();
            });

            it('should cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).toHaveBeenCalled();
            });

            it('should remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).not.toContain(this.effectSpy);
            });
        });

        describe('when an effect has a non-untilEndOfShootoutPhase duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'persistent';
                this.engine.onShootoutPhaseFinished();
            });

            it('should not cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).not.toHaveBeenCalled();
            });

            it('should not remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).toContain(this.effectSpy);
            });
        });
    });

    describe('onPhaseEnded()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.engine.effects = [this.effectSpy];
        });

        describe('when an effect has untilEndOfPhase duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'untilEndOfPhase';
                this.engine.onPhaseEnded({ phase: 'high noon' });
            });

            it('should cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).toHaveBeenCalled();
            });

            it('should remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).not.toContain(this.effectSpy);
            });
        });

        describe('when an effect has a non-untilEndOfPhase duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'persistent';
                this.engine.onPhaseEnded({ phase: 'high noon' });
            });

            it('should not cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).not.toHaveBeenCalled();
            });

            it('should not remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).toContain(this.effectSpy);
            });
        });
    });

    describe('onAtEndOfPhase()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.engine.effects = [this.effectSpy];
        });

        describe('when an effect has atEndOfPhase duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'atEndOfPhase';
                this.engine.onAtEndOfPhase({phase: 'high noon'});
            });

            it('should cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).toHaveBeenCalled();
            });

            it('should remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).not.toContain(this.effectSpy);
            });
        });

        describe('when an effect has a non-atEndOfPhase duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'persistent';
                this.engine.onAtEndOfPhase({phase: 'high noon'});
            });

            it('should not cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).not.toHaveBeenCalled();
            });

            it('should not remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).toContain(this.effectSpy);
            });
        });
    });

    describe('onRoundEnded()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.engine.effects = [this.effectSpy];
        });

        describe('when an effect has untilEndOfRound duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'untilEndOfRound';
                this.engine.onRoundEnded();
            });

            it('should cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).toHaveBeenCalled();
            });

            it('should remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).not.toContain(this.effectSpy);
            });
        });

        describe('when an effect has a non-untilEndOfRound duration', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.effectSpy.duration = 'persistent';
                this.engine.onRoundEnded();
            });

            it('should not cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).not.toHaveBeenCalled();
            });

            it('should not remove the effect from the list', function(this: Fixture) {
                expect(this.engine.effects).toContain(this.effectSpy);
            });
        });
    });

    describe('custom duration event handlers', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.effectSpy.duration = 'custom';
            this.listener = jasmine.createSpy('listener');
            this.effectSpy.until = {foo: this.listener};
            this.effectSpy2 = effectFixture(this.gameSpy);
            this.effectSpy2.isInActiveLocation.and.returnValue(true);
            this.effectSpy2.targetLocation = ['play area'];
            this.effectSpy2.duration = 'custom';
            this.effectSpy2.until = { foo: () => true };

            this.engine.add(this.effectSpy);
            this.engine.add(this.effectSpy2);

            this.handler = this.engine.createCustomDurationHandler(this.effectSpy);
        });

        describe('when called for an unregistered event', function(this: Fixture) {
            it('should not crash', function(this: Fixture) {
                expect(() => this.handler({ name: 'bar' }, 1)).not.toThrow();
            });
        });

        describe('when the until listener returns true', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.listener.and.returnValue(true);
                this.event = { name: 'foo' };
                this.handler(this.event, 1, 2, 3);
            });

            it('should call the listener with the right arguments', function(this: Fixture) {
                expect(this.effectSpy.until.foo).toHaveBeenCalledWith(this.event, 1, 2, 3);
            });

            it('should cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).toHaveBeenCalled();
            });

            it('should unregister event listeners', function(this: Fixture) {
                expect(this.gameSpy.removeListener).toHaveBeenCalledWith('foo', jasmine.any(Function));
                expect(this.engine.customDurationEvents).not.toContain(jasmine.objectContaining<EffectEngine<Game>['customDurationEvents'][number]>({ effect: this.effectSpy }));
            });

            it('should remove the effect from play', function(this: Fixture) {
                expect(this.engine.effects).not.toContain(this.effectSpy);
            });

            it('should not remove listeners for other effects', function(this: Fixture) {
                expect(this.engine.customDurationEvents).toContain(jasmine.objectContaining<EffectEngine<Game>['customDurationEvents'][number]>({ effect: this.effectSpy2 }));
            });
        });

        describe('when the until listener returns false', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.listener.and.returnValue(false);
                this.event = { name: 'foo' };
                this.handler(this.event, 1, 2, 3);
            });

            it('should call the listener with the right arguments', function(this: Fixture) {
                expect(this.effectSpy.until.foo).toHaveBeenCalledWith(this.event, 1, 2, 3);
            });

            it('should not cancel the effect', function(this: Fixture) {
                expect(this.effectSpy.cancel).not.toHaveBeenCalled();
            });

            it('should not unregister event listeners', function(this: Fixture) {
                expect(this.gameSpy.removeListener).not.toHaveBeenCalledWith('foo', jasmine.any(Function));
                expect(this.engine.customDurationEvents).toContain(jasmine.objectContaining<EffectEngine<Game>['customDurationEvents'][number]>({ effect: this.effectSpy }));
            });

            it('should not remove the effect from play', function(this: Fixture) {
                expect(this.engine.effects).toContain(this.effectSpy);
            });

            it('should not remove listeners for other effects', function(this: Fixture) {
                expect(this.engine.customDurationEvents).toContain(jasmine.objectContaining<EffectEngine<Game>['customDurationEvents'][number]>({ effect: this.effectSpy2 }));
            });
        });
    });
});
