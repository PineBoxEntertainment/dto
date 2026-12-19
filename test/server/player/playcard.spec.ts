import {spiedCard, spiedGame} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';

import type Game=require('../../../server/game/game.js');
import type DrawCard=require('../../../server/game/drawcard.js');

import ShoppinCardAction=require('../../../server/game/PlayActions/ShoppinCardAction.js');
interface Fixture {
    player: WithSpies<Player, 'addOutfitToTown'>;
    gameSpy: WithSpies<Game, 'addMessage' | 'resolveAbility' | 'queueStep' | 'raiseEvent'>;
    cardSpy: WithSpies<DrawCard, 'getPlayActions' | 'getType'>;
    canPlay: boolean;
    playActionSpy: WithSpies<ShoppinCardAction, 'meetsRequirements' | 'canPayCosts' | 'canResolveTargets'>;
    playActionSpy2: WithSpies<ShoppinCardAction, 'meetsRequirements' | 'canPayCosts' | 'canResolveTargets'>;
}
import Player=require('../../../server/game/player.js');

import PlayActionPrompt=require('../../../server/game/gamesteps/playactionprompt.js');

describe('Player', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['addMessage', 'resolveAbility', 'queueStep', 'raiseEvent']);
        this.player = spyMethods(new Player('1', { username: 'Player 1', settings: {} }, true, this.gameSpy), ['addOutfitToTown']);
        this.player.initialise();
    });

    describe('playCard', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.playActionSpy = spyMethods(new ShoppinCardAction(), ['meetsRequirements', 'canPayCosts', 'canResolveTargets']);
            this.cardSpy = spiedCard(['getPlayActions', 'getType']);

            this.player.hand.push(this.cardSpy);
            this.cardSpy.location = 'hand';
            this.cardSpy.controller = this.player;
        });

        describe('when card is undefined', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.player.hand.pop();
                this.canPlay = this.player.playCard(undefined);
            });

            it('should return false', function(this: Fixture) {
                expect(this.canPlay).toBe(false);
            });

            it('should not put the card in play', function(this: Fixture) {
                expect(this.player.cardsInPlay).not.toContain(this.cardSpy);
            });
        });

        describe('when card has play actions', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.getPlayActions.and.returnValue([this.playActionSpy]);
            });

            describe('when the requirements are met and the costs can be paid', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.playActionSpy.meetsRequirements.and.returnValue(true);
                    this.playActionSpy.canPayCosts.and.returnValue(true);
                    this.playActionSpy.canResolveTargets.and.returnValue(true);
                });

                it('should resolve the play action', function(this: Fixture) {
                    this.player.playCard(this.cardSpy);
                    expect(this.gameSpy.resolveAbility).toHaveBeenCalledWith(this.playActionSpy, jasmine.objectContaining({ game: this.gameSpy, player: this.player, source: this.cardSpy }));
                });

                it('should return true', function(this: Fixture) {
                    expect(this.player.playCard(this.cardSpy)).toBe(true);
                });
            });

            describe('when the requirements are met but the costs cannot be paid', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.playActionSpy.meetsRequirements.and.returnValue(true);
                    this.playActionSpy.canPayCosts.and.returnValue(false);
                    this.playActionSpy.canResolveTargets.and.returnValue(true);
                });

                it('should not resolve the play action', function(this: Fixture) {
                    this.player.playCard(this.cardSpy);
                    expect(this.gameSpy.resolveAbility).not.toHaveBeenCalled();
                });

                it('should return false', function(this: Fixture) {
                    expect(this.player.playCard(this.cardSpy)).toBe(false);
                });
            });

            describe('when the costs can be paid but the requirements are not met', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.playActionSpy.meetsRequirements.and.returnValue(false);
                    this.playActionSpy.canPayCosts.and.returnValue(true);
                    this.playActionSpy.canResolveTargets.and.returnValue(true);
                });

                it('should not resolve the play action', function(this: Fixture) {
                    this.player.playCard(this.cardSpy);
                    expect(this.gameSpy.resolveAbility).not.toHaveBeenCalled();
                });

                it('should return false', function(this: Fixture) {
                    expect(this.player.playCard(this.cardSpy)).toBe(false);
                });
            });

            describe('when targets cannot be resolved', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.playActionSpy.meetsRequirements.and.returnValue(true);
                    this.playActionSpy.canPayCosts.and.returnValue(true);
                    this.playActionSpy.canResolveTargets.and.returnValue(false);
                });

                it('should not resolve the play action', function(this: Fixture) {
                    this.player.playCard(this.cardSpy);
                    expect(this.gameSpy.resolveAbility).not.toHaveBeenCalled();
                });

                it('should return false', function(this: Fixture) {
                    expect(this.player.playCard(this.cardSpy)).toBe(false);
                });
            });
        });

        describe('when card has multiple matching play actions', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.playActionSpy.meetsRequirements.and.returnValue(true);
                this.playActionSpy.canPayCosts.and.returnValue(true);
                this.playActionSpy.canResolveTargets.and.returnValue(true);
                this.playActionSpy2 = spyMethods(new ShoppinCardAction(), ['meetsRequirements', 'canPayCosts', 'canResolveTargets']);
                this.playActionSpy2.meetsRequirements.and.returnValue(true);
                this.playActionSpy2.canPayCosts.and.returnValue(true);
                this.playActionSpy2.canResolveTargets.and.returnValue(true);
                this.cardSpy.getPlayActions.and.returnValue([this.playActionSpy, this.playActionSpy2]);
            });

            it('should prompt the player to choose a play action', function(this: Fixture) {
                this.player.playCard(this.cardSpy);
                expect(this.gameSpy.queueStep).toHaveBeenCalledWith(jasmine.any(PlayActionPrompt));
            });

            it('should return true', function(this: Fixture) {
                expect(this.player.playCard(this.cardSpy)).toBe(true);
            });
        });
    });
});
