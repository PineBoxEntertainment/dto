import {spiedGame, spiedPlayer, spiedCard} from '../../helpers/fixtures.js';
import {actionContext} from '../../helpers/actionContext.js';
import PutIntoPlay = require('../../../server/game/GameActions/PutIntoPlay.js');
import type {WithSpies} from '../../helpers/spies.js';
import type Game from '../../../server/game/game.js';
import type Player from '../../../server/game/player.js';
import type DrawCard from '../../../server/game/drawcard.js';
import type {StandardPlayContext} from '../../../server/game/types/standardPlay.js';
interface Fixture {
    gameSpy: Game;
    playerSpy: WithSpies<Player, 'canPutIntoPlay' | 'isCardInPlayableLocation' | 'putIntoPlay'>;
    cardSpy: WithSpies<DrawCard, 'getType'>;
    context: StandardPlayContext;
    action: ShoppinCardAction
}
import ShoppinCardAction = require('../../../server/game/PlayActions/ShoppinCardAction');

describe('ShoppinCardAction', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['addMessage', 'on', 'raiseEvent', 'removeListener']);
        this.playerSpy = spiedPlayer(['canPutIntoPlay', 'isCardInPlayableLocation', 'putIntoPlay']);
        this.cardSpy = spiedCard(['getType']);
        this.cardSpy.controller = this.playerSpy;
        this.cardSpy.owner = this.playerSpy;
        this.context = actionContext(this.gameSpy, this.playerSpy, this.cardSpy);
        spyOn(this.gameSpy, 'resolveGameAction').and.returnValue(PutIntoPlay.createEvent({player: this.playerSpy, card: this.cardSpy}));
        this.action = new ShoppinCardAction();
    });

    describe('meetsRequirements()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.gameSpy.currentPhase = 'high noon';
            this.playerSpy.canPutIntoPlay.and.returnValue(true);
            this.playerSpy.isCardInPlayableLocation.and.returnValue(true);
            this.cardSpy.location = 'hand';
            this.cardSpy.getType.and.returnValue('dude');
        });

        describe('when all conditions are met', function(this: Fixture) {
            it('should return true', function(this: Fixture) {
                expect(this.action.meetsRequirements(this.context)).toBe(true);
            });
        });

        describe('when the phase not high noon', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.gameSpy.currentPhase = 'gambling';
            });

            it('should return false', function(this: Fixture) {
                expect(this.action.meetsRequirements(this.context)).toBe(false);
            });
        });

        describe('when the card is not in a valid location', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.playerSpy.isCardInPlayableLocation.and.returnValue(false);
            });

            it('should return false', function(this: Fixture) {
                expect(this.action.meetsRequirements(this.context)).toBe(false);
            });
        });

        describe('when the card is an action', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.getType.and.returnValue('action');
            });

            it('should return false', function(this: Fixture) {
                expect(this.action.meetsRequirements(this.context)).toBe(false);
            });
        });

        describe('when the card cannot be put into play', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.playerSpy.canPutIntoPlay.and.returnValue(false);
            });

            it('should return false', function(this: Fixture) {
                expect(this.action.meetsRequirements(this.context)).toBe(false);
            });
        });
    });

    describe('executeHandler()', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.action.executeHandler(this.context);
        });

        it('should put the card into play', function(this: Fixture) {
            // TODO M2 should probably do a better test to see if GameActions.putIntoPlay was called
            expect(this.gameSpy.resolveGameAction).toHaveBeenCalled();
        });
    });
});
