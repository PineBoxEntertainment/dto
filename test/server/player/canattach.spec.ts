import {player as playerFixture, card as cardFixture, spiedCard, spiedGame} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';

import type Game=require('../../../server/game/game.js');
import type DrawCard=require('../../../server/game/drawcard.js');

interface Fixture {
    player: WithSpies<Player, 'addOutfitToTown'>;
    gameSpy: WithSpies<Game, 'raiseEvent'>;
    cardSpy: WithSpies<DrawCard, 'getGameLocation'>;
    attachmentSpy: WithSpies<DrawCard, 'canAttach' | 'getType' | 'isImprovement'>;
    location: jasmine.Spy;
}
import Player=require('../../../server/game/player.js');

describe('Player', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['raiseEvent']);
        this.player = spyMethods(new Player('1', { username: 'Player 1', settings: {} }, true, this.gameSpy), ['addOutfitToTown']);
        this.player.initialise();

        this.cardSpy = spiedCard(['getGameLocation']);
        this.location = spyOnProperty(this.cardSpy, 'locationCard', 'get');
        this.cardSpy.location = 'play area';
        this.attachmentSpy = spiedCard(['canAttach', 'getType', 'isImprovement']);
        this.attachmentSpy.canAttach.and.returnValue(true);
        this.attachmentSpy.controller = this.player;
    });

    describe('canAttach()', function(this: Fixture) {
        describe('when everything is correct', function(this: Fixture) {
            it('should return true', function(this: Fixture) {
                expect(this.player.canAttach(this.attachmentSpy, this.cardSpy, 'ability')).toBe(true);
            });
        });

        describe('when the card is not in play area', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.location = 'hand';
            });

            it('should return false', function(this: Fixture) {
                expect(this.player.canAttach(this.attachmentSpy, this.cardSpy, 'ability')).toBe(false);
            });
        });

        describe('when shoppin in uncontrolled location', function(this: Fixture) {
            it('should return false', function(this: Fixture) {
                this.location.and.returnValue(cardFixture(playerFixture(undefined, 'Other')));
                expect(this.player.canAttach(this.attachmentSpy, this.cardSpy, 'shoppin')).toBe(false);
            });
        });

        describe('when shoppin in controlled location', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.location.and.returnValue(cardFixture(this.player));
            });

            it('should return false if parent booted', function(this: Fixture) {
                this.cardSpy.booted = true;
                expect(this.player.canAttach(this.attachmentSpy, this.cardSpy, 'shoppin')).toBe(false);
            });

            it('should return true if parent unbooted', function(this: Fixture) {
                expect(this.player.canAttach(this.attachmentSpy, this.cardSpy, 'shoppin')).toBe(true);
            });
        });

        describe('when the attachment cannot be attached to the card', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.attachmentSpy.canAttach.and.returnValue(false);
            });

            it('should return false', function(this: Fixture) {
                expect(this.player.canAttach(this.attachmentSpy, this.cardSpy, 'ability')).toBe(false);
            });
        });
    });
});
