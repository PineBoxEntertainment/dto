import {spiedGame, spiedDude} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';

import type Game=require('../../../server/game/game.js');

import type DudeCard=require('../../../server/game/dudecard.js');

interface Fixture {
    player: WithSpies<Player, 'addOutfitToTown'>;
    gameSpy: WithSpies<Game, 'queueSimpleStep' | 'queueStep' | 'raiseEvent' | 'addMessage' | 'takeControl' | 'isSolo'>;
    cardSpy: WithSpies<DudeCard, 'getCost' | 'isUnique' | 'applyPersistentEffects' | 'moveTo' | 'isToken' | 'getType' | 'moveToLocation' | 'entersPlay' | 'hasKeyword' | 'isGadget'>;
    context: { costs: { ghostrock: number
    } }; opponent: WithSpies<Player, 'addOutfitToTown'>; }
import AttachmentPrompt=require('../../../server/game/gamesteps/attachmentprompt.js');
import Player=require('../../../server/game/player.js');

describe('Player', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['queueSimpleStep', 'queueStep', 'raiseEvent', 'addMessage', 'takeControl', 'isSolo']);
        this.player = spyMethods(new Player('1', { username: 'Player 1', settings: {} }, true, this.gameSpy), ['addOutfitToTown']);
        this.player.initialise();

        this.gameSpy.queueSimpleStep.and.callFake((func: () => unknown) => func());

        this.cardSpy = spiedDude([
            'getCost', 'isUnique', 'applyPersistentEffects', 'moveTo', 'isToken', 'getType', 'moveToLocation',
            'entersPlay', 'hasKeyword', 'isGadget'
        ]);
        this.cardSpy.controller = this.player;
        this.cardSpy.owner = this.player;
        this.player.hand.push(this.cardSpy);
        this.cardSpy.location = 'hand';
        this.cardSpy.getType.and.returnValue('dude');
        this.context = {
            costs: { ghostrock: 1 }
        };
    });

    describe('putIntoPlay', function(this: Fixture) {
        describe('when the playing type is shoppin', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.player.putIntoPlay(this.cardSpy, { playingType: 'shoppin', context: this.context });
            });
            it('should add the card to cards in play', function(this: Fixture) {
                expect(this.player.cardsInPlay).toContain(this.cardSpy);
            });
            it('should be placed face up', function(this: Fixture) {
                expect(this.cardSpy.facedown).toBe(false);
            });
            it('should apply effects for the card', function(this: Fixture) {
                expect(this.cardSpy.applyPersistentEffects).toHaveBeenCalled();
            });
            it('should raise the onCardEntersPlay event', function(this: Fixture) {
                expect(this.gameSpy.raiseEvent).toHaveBeenCalledWith('onCardEntersPlay', jasmine.objectContaining({ card: this.cardSpy, playingType: 'shoppin' }));
            });
        });

        describe('when card is an attachment', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.cardSpy.getType.and.returnValue('goods');
                this.player.putIntoPlay(this.cardSpy, { playingType: 'shoppin', context: this.context });
            });

            it('should prompt for attachment target', function(this: Fixture) {
                expect(this.gameSpy.queueStep).toHaveBeenCalledWith(jasmine.any(AttachmentPrompt));
            });
            it('should not remove the card from hand', function(this: Fixture) {
                expect(this.player.hand).toContain(this.cardSpy);
            });
        });

        describe('when the playing type is setup', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.gameSpy.currentPhase = 'setup';
                this.player.putIntoPlay(this.cardSpy, { playingType: 'setup', context: this.context });
            });
            it('should add the card to cards in play', function(this: Fixture) {
                expect(this.player.cardsInPlay).toContain(this.cardSpy);
            });
            it('should not be placed face down', function(this: Fixture) {
                expect(this.cardSpy.facedown).toBe(false);
            });
            it('should apply effects for the card', function(this: Fixture) {
                expect(this.cardSpy.applyPersistentEffects).toHaveBeenCalledWith();
            });
            it('should raise the onCardEntersPlay event', function(this: Fixture) {
                expect(this.gameSpy.raiseEvent).toHaveBeenCalledWith('onCardEntersPlay', jasmine.objectContaining({ card: this.cardSpy, playingType: 'setup' }));
            });
        });

        describe('when the card is not controlled by the player', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.opponent = spyMethods(new Player('2', { username: 'Player 2', settings: {} }, true, this.gameSpy), ['addOutfitToTown']);
                this.opponent.initialise();
                this.cardSpy.controller = this.opponent;
                this.cardSpy.owner = this.opponent;
                this.opponent.hand.push(this.cardSpy);
                this.player.hand = [];

                this.player.putIntoPlay(this.cardSpy, { playingType: 'shoppin', context: this.context });
            });

            it('should add the card to cards in play', function(this: Fixture) {
                expect(this.player.cardsInPlay).toContain(this.cardSpy);
            });

            it('should transfer control to the player', function(this: Fixture) {
                expect(this.cardSpy.controller).toBe(this.player);
            });
        });
    });
});
