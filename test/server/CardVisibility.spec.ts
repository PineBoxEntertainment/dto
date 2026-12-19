import type {VisibilityCard, VisibilityGame, VisibilityPlayer} from '../../server/game/types/visibility.js';
import {spyObject, type SpyMethods} from '../helpers/spies.js';
type Viewer = VisibilityPlayer & SpyMethods<'isSpectator' | 'equals'>;
interface Fixture {
    specator: Viewer; controller: Viewer; opponent: Viewer;
    card: VisibilityCard;
    gameSpy: VisibilityGame<Viewer>;
    visibility: CardVisibility<VisibilityCard, Viewer>;
}
import CardVisibility = require('../../server/game/cardvisibility.js');

describe('CardVisibility', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.specator = spyObject('spectator', ['isSpectator', 'equals']);
        this.specator.isSpectator.and.returnValue(true);
        this.controller = spyObject('controller', ['isSpectator', 'equals']);
        this.controller.readyToStart = true;
        this.controller.equals.and.callFake((p: unknown) => {
            return this.controller === p;
        });
        this.opponent = spyObject('opponent', ['isSpectator', 'equals']);
        this.opponent.readyToStart = true;
        this.card = { location: 'play area', facedown: false, controller: this.controller, getType: () => 'dude' };
        this.gameSpy = { getPlayers: () => [this.controller, this.opponent], isSolo: () => false };

        this.visibility = new CardVisibility(this.gameSpy);
    });

    describe('isVisible()', function(this: Fixture) {
        describe('when the card face up', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.facedown = false;
            });

            describe('and it is in a open information location', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.location = 'discard pile';
                });

                it('should return true for the controller', function(this: Fixture) {
                    expect(this.visibility.isVisible(this.card, this.controller)).toBe(true);
                });

                it('should return true for the opponent', function(this: Fixture) {
                    expect(this.visibility.isVisible(this.card, this.opponent)).toBe(true);
                });

                it('should return true for spectators', function(this: Fixture) {
                    expect(this.visibility.isVisible(this.card, this.specator)).toBe(true);
                });
            });

            describe('and it is in a hidden information location', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.location = 'hand';
                });

                it('should return true for the controller', function(this: Fixture) {
                    expect(this.visibility.isVisible(this.card, this.controller)).toBe(true);
                });

                it('should return false for the opponent', function(this: Fixture) {
                    expect(this.visibility.isVisible(this.card, this.opponent)).toBe(false);
                });

                it('should return false for spectators', function(this: Fixture) {
                    expect(this.visibility.isVisible(this.card, this.specator)).toBe(false);
                });

                describe('when showHand is on', function(this: Fixture) {
                    beforeEach(function(this: Fixture) {
                        this.gameSpy.showHand = true;
                    });

                    it('should still return false for the opponent', function(this: Fixture) {
                        expect(this.visibility.isVisible(this.card, this.opponent)).toBe(false);
                    });

                    it('should return true for spectators', function(this: Fixture) {
                        expect(this.visibility.isVisible(this.card, this.specator)).toBe(true);
                    });
                });
            });

            describe('and it is in the draw deck', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.location = 'draw deck';
                });

                it('should return false for the controller', function(this: Fixture) {
                    expect(this.visibility.isVisible(this.card, this.controller)).toBe(false);
                });

                it('should return true for the controller if showDeck is on', function(this: Fixture) {
                    this.controller.showDeck = true;

                    expect(this.visibility.isVisible(this.card, this.controller)).toBe(true);
                });
            });
        });

        describe('when the card is face down', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.facedown = true;
                this.card.location = 'play area';
            });

            it('should return true for the controller', function(this: Fixture) {
                expect(this.visibility.isVisible(this.card, this.controller)).toBe(true);
            });

            it('should return false for the opponent', function(this: Fixture) {
                expect(this.visibility.isVisible(this.card, this.opponent)).toBe(false);
            });

            it('should return false for spectators', function(this: Fixture) {
                expect(this.visibility.isVisible(this.card, this.specator)).toBe(false);
            });
        });
    });

    describe('addRule()', function(this: Fixture) {
        it('should allow otherwise disallowed cards to be visible', function(this: Fixture) {
            this.card.location = 'plot deck';
            this.visibility.addRule((card, player) => player === this.opponent);

            expect(this.visibility.isVisible(this.card, this.opponent)).toBe(true);
        });
    });
});
