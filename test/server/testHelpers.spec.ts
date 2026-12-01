import GameFlowWrapper = require('../helpers/gameflowwrapper.js');
import DeckBuilder = require('../helpers/DeckBuilder.js');
import {matchCardByNameAndPack} from '../helpers/cardutil.js';

describe('Typed integration fixtures', () => {
    it('keeps each player wrapper associated with its actual player', () => {
        const flow = new GameFlowWrapper({numOfPlayers: 2});
        const seen: string[] = [];
        flow.eachPlayerInFirstPlayerOrder(wrapper => {
            seen.push(wrapper.name);
        });
        expect(seen.sort()).toEqual(['player1', 'player2']);
        expect(flow.playerToPlayerWrapperIndex.get(flow.allPlayers[0].player)).toBe(flow.allPlayers[0]);
        expect(flow.playerToPlayerWrapperIndex.get(flow.allPlayers[1].player)).toBe(flow.allPlayers[1]);
    });

    it('builds numeric card counts and retains selected starting cards', () => {
        const builder = new DeckBuilder();
        const deck = builder.buildDeck({outfitTitle: 'Law Dogs', addDefaultDeck: false,
            cardTitles: [{name: 'Jake Smiley', count: 2}], startingTitles: ['Jake Smiley']});
        expect(deck.drawCards[0].count).toBe(2);
        expect(deck.drawCards[0].starting).toBe(1);
        expect(deck.starting).toBe(1);
    });

    it('matches optional pack labels without requiring an entire database record', () => {
        const match = matchCardByNameAndPack('Test (dtr)');
        expect(match({title: 'Test', pack_code: 'dtr'})).toBe(true);
        expect(match({title: 'Test', pack_code: 'other'})).toBe(false);
        expect(match({})).toBe(false);
    });

    it('draws the requested cards when the deck is an array', () => {
        const flow = new GameFlowWrapper();
        const wrapper = flow.allPlayers[0];
        const deck = new DeckBuilder().buildDeck({outfitTitle: 'Law Dogs', cardTitles: [], startingTitles: []});
        wrapper.selectDeck(deck);
        flow.startGame();
        const drag = spyOn(wrapper, 'dragCard');
        wrapper.drawCardsToHand(2);
        expect(drag.calls.count()).toBe(2);
    });
});
