import { spiedCard } from '../../helpers/fixtures.js';
import { type WithSpies } from '../../helpers/spies.js';
import type DrawCard = require('../../../server/game/drawcard.js');

interface Fixture {
    action: GameAction;
    cardSpy: WithSpies<DrawCard, 'allowGameAction'>;
    context: {source: DrawCard
    }; options: {isCardEffect: boolean}; props: Parameters<GameAction['allow']>[0]; canChange: jasmine.Spy; }
import GameAction = require('../../../server/game/GameActions/GameAction');

describe('GameAction', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.action = new GameAction('boot');
    });

    describe('allow()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.cardSpy = spiedCard(['allowGameAction']);
            this.cardSpy.allowGameAction.and.returnValue(true);
            this.context = { source: this.cardSpy };
            this.options = { isCardEffect: true };
            this.props = { card: this.cardSpy, context: this.context, options: this.options };

            // Inheritors should override canChangeGameState, so explicitly spy
            // on it in these tests to simulate that.
            this.canChange = spyOn(this.action, 'canChangeGameState').and.returnValue(true);
        });

        describe('when game state can be changed and target is not immune', function(this: Fixture) {
            it('should check the game state', function(this: Fixture) {
                this.action.allow(this.props);

                expect(this.action.canChangeGameState).toHaveBeenCalledWith(this.props);
            });

            it('should check the card for immunity', function(this: Fixture) {
                this.action.allow(this.props);

                expect(this.cardSpy.allowGameAction).toHaveBeenCalledWith('boot', this.context, this.options);
            });

            it('should return true', function(this: Fixture) {
                expect(this.action.allow(this.props)).toBe(true);
            });
        });

        describe('when game state cannot be changed', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.canChange.and.returnValue(false);
            });

            it('should return false', function(this: Fixture) {
                expect(this.action.allow(this.props)).toBe(false);
            });
        });

        describe('when the card is immune', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.allowGameAction.and.returnValue(false);
            });

            it('should return false', function(this: Fixture) {
                expect(this.action.allow(this.props)).toBe(false);
            });

            it('should ignore immunity if the force flag is passed', function(this: Fixture) {
                const props = Object.assign({ force: true }, this.props);
                expect(this.action.allow(props)).toBe(true);
            });
        });
    });

    describe('createEvent()', function(this: Fixture) {
        it('should force inheritors to override', function(this: Fixture) {
            expect(() => this.action.createEvent({})).toThrow();
        });
    });
});
