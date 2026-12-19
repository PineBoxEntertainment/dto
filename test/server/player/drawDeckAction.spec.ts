import {card as cardFixture, spiedGame} from '../../helpers/fixtures.js';
import {spyMethods} from '../../helpers/spies.js';

import Player=require('../../../server/game/player.js');
import type DrawCard from '../../../server/game/drawcard.js';

describe('the Player', () => {
    let player: Player;
    let drawDeck: DrawCard[];

    beforeEach(() => {
        const game = spiedGame(['raiseEvent']);
        player = spyMethods(new Player('1', { username: 'Player 1', settings: {} }, true, game), ['addOutfitToTown']);
        drawDeck = [cardFixture(player, {title: 'card1'}), cardFixture(player, {title: 'card2'})];
        player.deck = {};
        player.initialise();

        player.drawDeck = drawDeck;
    });

    describe('the drawDeckAction() function', () => {
        describe('when amount is less than # of cards in deck', () => {
            it('should return amount of cards', () => {
                const cards = player.drawDeckAction(2, jasmine.createSpy('callback'));
                expect(cards.length).toBe(2);
            });

            it('should call callback for each card', () => {
                const callback = jasmine.createSpy('callback');
                player.searchDrawDeck(2, callback);

                expect(callback).toHaveBeenCalledTimes(2);
            });
        });

        describe('when amount is greater than # cards in draw deck', () => {
            it('should return amount of cards', () => {
                const cards = player.drawDeckAction(2, card => {
                    player.drawDeck = player.drawDeck.filter(drawCard => card !== drawCard);
                });
                expect(cards.length).toBe(2);
            });

            it('should call callback for each card', () => {
                const callback = jasmine.createSpy('callback');
                player.drawDeckAction(2, callback);

                expect(callback).toHaveBeenCalledTimes(2);
            });

            it('shuffles discard to draw deck', () => {
                const callback = jasmine.createSpy('callback');
                player.shuffleDiscardToDrawDeck = jasmine.createSpy('shuffleDiscardToDrawDeck');
                player.drawDeckAction(3, callback);

                expect(player.shuffleDiscardToDrawDeck).toHaveBeenCalledTimes(1);
            });
        });
    });
});
