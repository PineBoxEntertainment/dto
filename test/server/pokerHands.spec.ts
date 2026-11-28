import HandResult = require('../../server/game/handresult');

function card(value: number, suit = 'Clubs', code = 'ordinary') {
    return {value, suit, code, uuid: `${value}-${suit}-${code}`, type: code === 'ordinary' ? 'dude' : 'joker', getType() {
        return this.type; 
    }};
}
function result(cards: ReturnType<typeof card>[] | null, lowest = false, solo = false) {
    return new HandResult(cards, lowest, solo).getHandRank();
}

describe('Poker hand evaluation', function() {
    it('ranks each standard hand and the Dead Man’s Hand', function() {
        const cases: [number, ReturnType<typeof card>[]][] = [
            [11, [card(1, 'Spades'), card(1), card(8, 'Spades'), card(8), card(11, 'Diams')]],
            [10, [card(13), card(13, 'Hearts'), card(13, 'Spades'), card(13, 'Diams'), card(13)]],
            [9, [card(13), card(12), card(11), card(10), card(9)]],
            [8, [card(13), card(13, 'Hearts'), card(13, 'Spades'), card(13, 'Diams'), card(2)]],
            [7, [card(13), card(13, 'Hearts'), card(13, 'Spades'), card(2), card(2, 'Hearts')]],
            [6, [card(13), card(11), card(8), card(5), card(2)]],
            [5, [card(13), card(12, 'Hearts'), card(11), card(10), card(9)]],
            [4, [card(13), card(13, 'Hearts'), card(13, 'Spades'), card(5), card(2)]],
            [3, [card(13), card(13, 'Hearts'), card(5), card(5, 'Spades'), card(2)]],
            [2, [card(13), card(13, 'Hearts'), card(8), card(5), card(2)]],
            [1, [card(13), card(11, 'Hearts'), card(8), card(5), card(2)]]
        ];
        for(const [rank, cards] of cases) {
            expect(result(cards).rank).toBe(rank);
        }
    });

    it('detects duplicate value/suit cards and records kickers', function() {
        const hand = result([card(13), card(13), card(11, 'Hearts'), card(8), card(2)]);
        expect(hand.cheatin).toBe(true);
        expect(hand.tiebreaker).toEqual([13]);
        expect(hand.tiebreakerHighCards?.map(item => item.value)).toEqual([11, 8, 2]);
    });

    it('uses jokers to complete a hand and preserves their identity', function() {
        const joker = card(0, '', 'generic-joker');
        const hand = result([card(13), card(13, 'Hearts'), card(13, 'Spades'), card(13, 'Diams'), joker]);
        expect(hand.rank).toBe(10);
        expect(hand.jokersUsed).toBe(1);
        expect(hand.cards).toContain(joker);
    });

    it('treats jokers as printed cards during lowball', function() {
        const hand = result([card(13), card(13, 'Hearts'), card(13, 'Spades'), card(13, 'Diams'), card(0, '', 'generic-joker')], true);
        expect(hand.rank).toBe(8);
        expect(hand.jokersUsed).toBe(0);
    });

    it('applies special joker modifiers and Heretic precedence in either order', function() {
        const devil = card(0, '', '10040');
        const heretic = card(0, '', '14040');
        const others = [card(13), card(8, 'Hearts'), card(2)];
        for(const jokers of [[devil, heretic], [heretic, devil]]) {
            const hand = result(others.concat(jokers));
            expect(hand.jokerMod).toBe(-1);
            expect(hand.cheatin).toBe(false);
            expect(hand.specialJoker).toBe(jokers[1]);
        }
    });

    it('chooses a legal Solo hand from duplicate cards', function() {
        const cards = [card(13), card(13), card(13, 'Hearts'), card(13, 'Spades'), card(13, 'Diams'), card(0, '', 'generic-joker')];
        const hand = result(cards, false, true);
        expect(hand.rank).toBe(10);
        expect(hand.cheatin).toBe(false);
        expect(hand.jokersUsed).toBe(1);
        expect(hand.cards?.length).toBe(5);
    });

    it('retains the default result for absent hands and ranks short hands without wild jokers', function() {
        expect(result(null).rank).toBe(0);
        expect(result([card(13), card(13, 'Hearts'), card(0, '', 'generic-joker')]).rank).toBe(2);
    });
});
