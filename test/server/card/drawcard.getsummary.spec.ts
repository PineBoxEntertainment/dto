import {player as playerFixture, spiedGame} from '../../helpers/fixtures.js';
import {spyMethods, type WithSpies} from '../../helpers/spies.js';
import type Player from '../../../server/game/player.js';
import type Game from '../../../server/game/game.js';
import type {EngineCardData} from '../../../server/game/types/physicalCards.js';
interface Fixture {
    gameSpy: WithSpies<Game, 'isCardVisible'>;
    testCard: EngineCardData;
    card: DrawCard;
    activePlayer: Player;
    summary: ReturnType<DrawCard['getSummary']>;
}
import DrawCard = require('../../../server/game/drawcard');

describe('DrawCard', function(this: Fixture) {
    function createPlayerSpy(name: string) {
        const player = spyMethods(playerFixture(), ['getCardSelectionState', 'isSpectator']);
        player.name = name;
        return player;
    }

    beforeEach(function(this: Fixture) {
        this.gameSpy = spiedGame(['isCardVisible']);
        this.gameSpy.isCardVisible.and.returnValue(true);
        spyOn(this.gameSpy.effectEngine, 'getAppliedEffectsOnTarget').and.returnValue([]);
        this.testCard = { code: '111', title: 'test 1', gang_code: 'neutral' };
        this.card = new DrawCard(playerFixture(this.gameSpy), this.testCard);
        this.card.game = this.gameSpy;
        this.activePlayer = createPlayerSpy('player1');
        this.card.owner = this.activePlayer;
    });

    describe('getSummary', function(this: Fixture) {
        describe('strength property', function(this: Fixture) {
            describe('when the card has non-zero strength', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.bullets = 5;
                    this.summary = this.card.getSummary(this.activePlayer);
                });

                it('should include the strength', function(this: Fixture) {
                    expect(('bullets' in this.summary ? this.summary.bullets : undefined)).toBe(5);
                });
            });

            describe('when the card has a zero strength', function(this: Fixture) {
                beforeEach(function(this: Fixture) {
                    this.card.bullets = 0;
                    this.summary = this.card.getSummary(this.activePlayer);
                });

                it('should include the strength', function(this: Fixture) {
                    expect(('bullets' in this.summary ? this.summary.bullets : undefined)).toBe(0);
                });
            });
        });

        describe('when a card is not visible', function(this: Fixture) {
            beforeEach(function(this: Fixture) {
                this.card.bullets = 5;
                const anotherPlayer = createPlayerSpy('player2');
                this.gameSpy.isCardVisible.and.returnValue(false);
                this.summary = this.card.getSummary(anotherPlayer);
            });

            it('should not include bullets', function(this: Fixture) {
                expect(('bullets' in this.summary ? this.summary.bullets : undefined)).toBeUndefined();
            });

            it('should not include influence', function(this: Fixture) {
                expect(('influence' in this.summary ? this.summary.influence : undefined)).toBeUndefined();
            });

            it('should not include keywords', function(this: Fixture) {
                expect(('keywords' in this.summary ? this.summary.keywords : undefined)).toBeUndefined();
            });

            it('should not include location', function(this: Fixture) {
                expect(('location' in this.summary ? this.summary.location : undefined)).toBeUndefined();
            });
        });
    });
});
