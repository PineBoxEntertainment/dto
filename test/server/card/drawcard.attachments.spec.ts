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

    describe('attachments', function(this: Fixture) {
        describe('does not cause errors', function(this: Fixture) {
            describe('when there are no attachments', function(this: Fixture) {
                it('should return false for hasAttachmentWithKeywords', function(this: Fixture) {
                    expect(this.card.hasAttachmentWithKeywords('weapon')).toBe(false);
                });
                it('should return empty for getAttachmentByKeywords', function(this: Fixture) {
                    expect(this.card.getAttachmentsByKeywords('weapon')).toEqual([]);
                });
            });
        });
    });
});
