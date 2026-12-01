import {card as cardFixture, spiedGame} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';
import { immediateEvent } from '../../helpers/immediateEvent.js';
import type Game=require('../../../server/game/game.js');

interface Fixture {
    player: WithSpies<Player, 'addOutfitToTown'>;
    gameSpy: WithSpies<Game, 'raiseEvent' | 'on' | 'resolveGameAction'>;
    card: DrawCard;
    attachment: DrawCard;
    options: { bottom: boolean
    }; callback: jasmine.Spy; opponent: Player; }
import Player=require('../../../server/game/player.js');
import DrawCard=require('../../../server/game/drawcard.js');

describe('Player', function(this: Fixture) {
    describe('moveCard', function(this: Fixture) {
        beforeEach(function(this: Fixture) {
            this.gameSpy = spiedGame(['raiseEvent', 'on', 'resolveGameAction']);
            this.player = spyMethods(new Player('1', { username: 'Player 1', settings: {} }, true, this.gameSpy), ['addOutfitToTown']);
            this.player.initialise();
            this.player.phase = 'high noon';

            this.gameSpy.raiseEvent.and.callFake(immediateEvent);
            this.card = new DrawCard(this.player, { code: '1', title: 'Test' });
        });

        describe('when the card is not in a pile', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.location = undefined;
            });

            it('should add the card to the player hand', function(this: Fixture) {
                this.player.moveCard(this.card, 'hand');
                expect(this.player.hand).toContain(this.card);
                expect(this.card.location).toBe('hand');
            });

            it('should add the card to the player discard pile', function(this: Fixture) {
                this.player.moveCard(this.card, 'discard pile');
                expect(this.player.discardPile).toContain(this.card);
                expect(this.card.location).toBe('discard pile');
            });

            it('should add the card to the player dead pile', function(this: Fixture) {
                this.player.moveCard(this.card, 'dead pile');
                expect(this.player.deadPile).toContain(this.card);
                expect(this.card.location).toBe('dead pile');
            });

            it('should add the card to the player play area', function(this: Fixture) {
                this.player.moveCard(this.card, 'play area');
                expect(this.player.cardsInPlay).toContain(this.card);
                expect(this.card.location).toBe('play area');
            });
        });

        describe('when the card is in a non-play-area pile', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.player.discardPile.push(this.card);
                this.card.location = 'discard pile';
                spyOn(this.card, 'leavesPlay');
                this.player.moveCard(this.card, 'hand');
            });

            it('should move it to the target pile', function(this: Fixture) {
                expect(this.player.hand).toContain(this.card);
            });

            it('should remove it from the original pile', function(this: Fixture) {
                expect(this.player.discardPile).not.toContain(this.card);
            });

            it('should not make the card leave play', function(this: Fixture) {
                expect(this.card.leavesPlay).not.toHaveBeenCalled();
            });

            it('should not to raise the left play event', function(this: Fixture) {
                expect(this.gameSpy.raiseEvent).not.toHaveBeenCalledWith('onCardLeftPlay', jasmine.any(Object), jasmine.any(Object));
            });
        });

        describe('when the card is in the play area', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.player.cardsInPlay.push(this.card);
                this.card.location = 'play area';
            });

            it('should make the card leave play', function(this: Fixture) {
                spyOn(this.card, 'leavesPlay');
                this.player.moveCard(this.card, 'dead pile');
                expect(this.card.leavesPlay).toHaveBeenCalled();
            });

            it('should raise the left play event', function(this: Fixture) {
                this.player.moveCard(this.card, 'dead pile');
                expect(this.gameSpy.raiseEvent).toHaveBeenCalled();
            });

            describe('when the card has attachments', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.attachment = new DrawCard(this.player, {});
                    this.attachment.parent = this.card;
                    this.attachment.location = 'play area';
                    this.card.attachments.push(this.attachment);
                    spyOn(this.player, 'discardCards');

                    this.player.moveCard(this.card, 'hand');
                });

                it('should discard the attachments', function(this: Fixture) {
                    expect(this.player.discardCards).toHaveBeenCalledWith(this.card.attachments, jasmine.any(Function), jasmine.any(Object));
                });
            });

            describe('when the card is an attachment', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.attachment = new DrawCard(this.player, {});
                    this.attachment.parent = this.card;
                    this.attachment.location = 'play area';
                    this.card.attachments.push(this.attachment);
                    spyOn(this.player, 'removeAttachment');

                    this.player.moveCard(this.attachment, 'hand');
                });

                it('should place the attachment in the target pile', function(this: Fixture) {
                    expect(this.player.hand).toContain(this.attachment);
                    expect(this.attachment.location).toBe('hand');
                });

                it('should remove the attachment from the card', function(this: Fixture) {
                    expect(this.card.attachments).not.toContain(this.attachment);
                });
            });
        });

        describe('when the target location is the draw deck', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.player.drawDeck = [cardFixture(this.player), cardFixture(this.player), cardFixture(this.player)];
            });

            it('should add the card to the top of the deck', function(this: Fixture) {
                this.player.moveCard(this.card, 'draw deck');
                expect(this.player.drawDeck[0]).toBe(this.card);
            });

            it('should add the card to the bottom of the deck when the option is passed', function(this: Fixture) {
                this.player.moveCard(this.card, 'draw deck', { bottom: true });
                expect(this.player.drawDeck.slice(-1)[0]).toBe(this.card);
            });

            it('should be able to move a card from top to bottom of the deck', function(this: Fixture) {
                this.player.drawDeck = [this.card, cardFixture(this.player), cardFixture(this.player), cardFixture(this.player)];
                this.card.location = 'draw deck';
                this.player.moveCard(this.card, 'draw deck', { bottom: true });
                expect(this.player.drawDeck.length).toBe(4);
                expect(this.player.drawDeck.slice(-1)[0]).toBe(this.card);
            });
        });

        describe('when moving a controlled card', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.options = { bottom: true };
                this.callback = jasmine.createSpy('callback');
                this.opponent = spyMethods(new Player('2', { username: 'Player 2', settings: {} }, true, this.gameSpy), ['addOutfitToTown']);
                spyOn(this.opponent, 'moveCard');
                this.card.owner = this.opponent;
            });

            describe('from out-of-play to in-play', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.location = 'discard pile';
                    this.player.moveCard(this.card, 'play area');
                });

                it('should not use the owner\'s moveCard', function(this: Fixture) {
                    expect(this.opponent.moveCard).not.toHaveBeenCalled();
                });
            });

            describe('from in-play to out-of-play', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.location = 'play area';

                    this.player.moveCard(this.card, 'discard pile', this.options, this.callback);
                });

                it('should use the owner\'s moveCard instead', function(this: Fixture) {
                    expect(this.opponent.moveCard).toHaveBeenCalledWith(this.card, 'discard pile', jasmine.objectContaining(this.options), this.callback);
                });
            });
        });
    });
});
