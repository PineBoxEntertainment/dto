import {game as gameFixture} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';

interface Fixture {
    game: Game;
    player1: WithSpies<Player, 'getHandRank'>;
    player2: WithSpies<Player, 'getHandRank'>;
}
import Game = require('../../../server/game/game.js');
import Player = require('../../../server/game/player.js');
import HandResult = require('../../../server/game/handresult.js');

function lowballRank(values: (number | null)[]) {
    return new HandResult(values.map((value, index) => ({
        value, suit: index % 2 ? 'Hearts' : 'Spades', uuid: String(index), code: 'fixture',
        getType: () => value === null ? 'joker' : 'dude'
    })), true).getHandRank();
}

describe('Game', function(this: Fixture) {
    beforeEach(function(this: Fixture) {
        this.game = gameFixture({name: 'Test Game'});

        this.player1 = spyMethods(new Player('1', { username: 'Player 1', settings: {} }, true, this.game), ['getHandRank']);
        this.player2 = spyMethods(new Player('2', { username: 'Player 2', settings: {} }, false, this.game), ['getHandRank']);
    });

    describe('resolveTiebreaker()', function(this: Fixture) {
        for(const [name, first, second] of [
            ['two-pair kickers', [10, 10, 6, 6, 3], [10, 10, 6, 6, null]],
            ['high-card tiebreakers', [13, 9, 7, 5, 1], [13, 9, 7, 5, null]]
        ] as const) {
            it(`compares ${name} with a lowball joker in either player order`, function(this: Fixture) {
                this.player1.getHandRank.and.returnValue(lowballRank([...first]));
                this.player2.getHandRank.and.returnValue(lowballRank([...second]));
                for(const lowball of [true, false]) {
                    const expected = {winner: lowball ? this.player2 : this.player1,
                        loser: lowball ? this.player1 : this.player2, decision: 'tiebreaker'} as const;
                    expect(this.game.resolveTiebreaker(this.player1, this.player2, lowball)).toEqual(expected);
                    expect(this.game.resolveTiebreaker(this.player2, this.player1, lowball)).toEqual(expected);
                }
            });
        }
        describe('when both players have same rank modifiers (sign)', function(this: Fixture) {
            it('should be exact tie if both rank modifiers are negative', function(this: Fixture) {
                this.player1.rankModifier = -1;
                this.player2.rankModifier = -1;
                const result = this.game.resolveTiebreaker(this.player1, this.player2);
                expect(result).toEqual({ decision: 'exact tie' });
            });

            it('should be exact tie if both rank modifiers are positive', function(this: Fixture) {
                this.player1.rankModifier = 1;
                this.player2.rankModifier = 1;
                const result = this.game.resolveTiebreaker(this.player1, this.player2);
                expect(result).toEqual({ decision: 'exact tie' });
            });
        });

        describe('when there is no tiebreaker for player1', function(this: Fixture) {
            it('should be exact tie', function(this: Fixture) {
                this.player1.getHandRank.and.callFake(function(this: Fixture) {
                    return { tiebreaker: undefined };
                });
                this.player2.getHandRank.and.callFake(function(this: Fixture) {
                    return { tiebreaker: [2, 3] };
                });
                const result = this.game.resolveTiebreaker(this.player1, this.player2);
                expect(result).toEqual({ decision: 'exact tie' });
            });
        });

        describe('when there is no tiebreaker for player2', function(this: Fixture) {
            it('should be exact tie', function(this: Fixture) {
                this.player1.getHandRank.and.callFake(function(this: Fixture) {
                    return { tiebreaker: [2, 3] };
                });
                this.player2.getHandRank.and.callFake(function(this: Fixture) {
                    return { tiebreaker: undefined };
                });
                const result = this.game.resolveTiebreaker(this.player1, this.player2);
                expect(result).toEqual({ decision: 'exact tie' });
            });
        });

        describe('when both hands are exactly the same', function(this: Fixture) {
            it('should be exact tie', function(this: Fixture) {
                this.player1.getHandRank.and.callFake(function(this: Fixture) {
                    return {
                        tiebreaker: [2, 3],
                        tiebreakerHighCards: [4]
                    };
                });
                this.player2.getHandRank.and.callFake(function(this: Fixture) {
                    return {
                        tiebreaker: [2, 3],
                        tiebreakerHighCards: [4]
                    };
                });
                const result = this.game.resolveTiebreaker(this.player1, this.player2);
                expect(result).toEqual({ decision: 'exact tie' });
            });
        });

        describe('when determining lowball hands', function(this: Fixture) {
            describe('if player1 does not have rank modifier', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.player1.rankModifier = 0;
                });
                describe('if player2\'s rank modifier is positive', function(this: Fixture) {
                    it('awards the hand to the unmodified player', function(this: Fixture) {
                        this.player2.rankModifier = 1;
                        const result = this.game.resolveTiebreaker(this.player1, this.player2, true);
                        expect(result).toEqual({
                            winner: this.player1,
                            loser: this.player2,
                            decision: 'rank modifier'
                        });
                    });
                });
                describe('if player2\'s rank modifier is negative', function(this: Fixture) {
                    it('player1 should be the winner', function(this: Fixture) {
                        this.player2.rankModifier = -1;
                        const result = this.game.resolveTiebreaker(this.player1, this.player2, true);
                        expect(result).toEqual({
                            winner: this.player1,
                            loser: this.player2,
                            decision: 'rank modifier'
                        });
                    });
                });
            });
            describe('if both player1 and player2 have rank modifier', function(this: Fixture) {
                describe('if player2\'s rank modifier is positive', function(this: Fixture) {
                    it('returns an exact tie', function(this: Fixture) {
                        this.player1.rankModifier = -1;
                        this.player2.rankModifier = 1;
                        const result = this.game.resolveTiebreaker(this.player1, this.player2, true);
                        expect(result).toEqual({decision: 'exact tie'});
                    });
                });
            });
            describe('if determining based on tiebreakers', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.player1.getHandRank.and.callFake(function(this: Fixture) {
                        return { tiebreaker: [2, 4] };
                    });
                });
                describe('if player2\'s tiebreaker is lower', function(this: Fixture) {
                    it('player2 should be the winner', function(this: Fixture) {
                        this.player2.getHandRank.and.callFake(function(this: Fixture) {
                            return { tiebreaker: [2, 3] };
                        });
                        const result = this.game.resolveTiebreaker(this.player1, this.player2, true);
                        expect(result).toEqual({
                            winner: this.player2,
                            loser: this.player1,
                            decision: 'tiebreaker'
                        });
                    });
                });
            });
            describe('if determining based on high cards', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.player1.getHandRank.and.callFake(function(this: Fixture) {
                        return {
                            tiebreaker: [],
                            tiebreakerHighCards: [{ value: 1 }, { value: 5 }, { value: 11 }]
                        };
                    });
                });
                describe('if player2\'s tiebreakerHighCards is lower', function(this: Fixture) {
                    it('player2 should be the winner', function(this: Fixture) {
                        this.player2.getHandRank.and.callFake(function(this: Fixture) {
                            return {
                                tiebreaker: [],
                                tiebreakerHighCards: [{ value: 1 }, { value: 4 }, { value: 12 }]
                            };
                        });
                        const result = this.game.resolveTiebreaker(this.player1, this.player2, true);
                        expect(result).toEqual({
                            winner: this.player2,
                            loser: this.player1,
                            decision: 'tiebreaker'
                        });
                    });
                });
            });
            describe('if determining based on tiebreaker and high cards', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.player1.getHandRank.and.callFake(function(this: Fixture) {
                        return {
                            tiebreaker: [2, 4],
                            tiebreakerHighCards: [{ value: 5 }]
                        };
                    });
                });
                describe('if player2\'s tiebreakerHighCards is lower', function(this: Fixture) {
                    it('player2 should be the winner', function(this: Fixture) {
                        this.player2.getHandRank.and.callFake(function(this: Fixture) {
                            return {
                                tiebreaker: [2, 4],
                                tiebreakerHighCards: [{ value: 3 }]
                            };
                        });
                        const result = this.game.resolveTiebreaker(this.player1, this.player2, true);
                        expect(result).toEqual({
                            winner: this.player2,
                            loser: this.player1,
                            decision: 'tiebreaker'
                        });
                    });
                });
            });
        });
    });
    describe('when determining shootout hands', function(this: Fixture) {
        describe('if player1 does not have rank modifier', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.player1.rankModifier = 0;
            });
            describe('if player2\'s rank modifier is positive', function(this: Fixture) {
                it('player1 should be the winner', function(this: Fixture) {
                    this.player2.rankModifier = 1;
                    const result = this.game.resolveTiebreaker(this.player1, this.player2);
                    expect(result).toEqual({
                        winner: this.player1,
                        loser: this.player2,
                        decision: 'rank modifier'
                    });
                });
            });
            describe('if player2\'s rank modifier is negative', function(this: Fixture) {
                it('awards the hand to the unmodified player', function(this: Fixture) {
                    this.player2.rankModifier = -1;
                    const result = this.game.resolveTiebreaker(this.player1, this.player2);
                    expect(result).toEqual({
                        winner: this.player1,
                        loser: this.player2,
                        decision: 'rank modifier'
                    });
                });
            });
        });
        describe('if both player1 and player2 have rank modifier', function(this: Fixture) {
            describe('if player2\'s rank modifier is positive', function(this: Fixture) {
                it('returns an exact tie', function(this: Fixture) {
                    this.player1.rankModifier = -1;
                    this.player2.rankModifier = 1;
                    const result = this.game.resolveTiebreaker(this.player1, this.player2);
                    expect(result).toEqual({decision: 'exact tie'});
                });
            });
        });
    });
});
