import {spiedGame, spiedPlayer, card as cardFixture} from '../helpers/fixtures.js';
import PlayWindow = require('../../server/game/gamesteps/playwindow.js');
import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
type Properties = ConstructorParameters<typeof CustomPlayAction<DrawCard, Player, Game, string, DrawCard>>[2];
import CustomPlayAction = require('../../server/game/PlayActions/CustomPlayAction.js');

function fixture(properties: Partial<Properties> = {}) {
    const player = spiedPlayer(['isAllowed']);
    player.isAllowed.and.returnValue(true);
    const card = cardFixture(player, {type_code: 'action'});
    const game = spiedGame([]);
    game.currentPlayWindow = new PlayWindow<DrawCard, Player, Game>(game, 'high noon', 'Noon');
    const handler = jasmine.createSpy('handler');
    const action = new CustomPlayAction<DrawCard, Player, Game, string, DrawCard>(game, card, Object.assign({title: 'Custom', playType: 'noon', handler}, properties));
    return {player, card, game, action, handler};
}
describe('custom play actions', () => {
    it('preserves physical source, game and player identities through callbacks', () => {
        const {player, card, game, action, handler} = fixture(); const context = action.createContext(player);
        expect(context.source).toBe(card); expect(context.game).toBe(game); expect(context.player).toBe(player);
        expect(action.meetsRequirements(context)).toBe(true); action.executeHandler(context); expect(handler).toHaveBeenCalledWith(context);
        expect(action.isAction()).toBe(true); expect(action.isCardAbility()).toBe(false);
    });
    it('checks play permission before invoking the condition', () => {
        const condition = jasmine.createSpy('condition').and.returnValue(true); const {player, action} = fixture({condition}); player.isAllowed.and.returnValue(false);
        expect(action.meetsRequirements(action.createContext(player))).toBe(false); expect(condition).not.toHaveBeenCalled();
    });
    it('retains live condition results and phase restrictions', () => {
        let allowed = false; const {player, game, action} = fixture({condition: () => allowed}); const context = action.createContext(player);
        expect(action.meetsRequirements(context)).toBe(false); allowed = true; expect(action.meetsRequirements(context)).toBe(true);
        game.getCurrentPlayWindowName = () => 'gambling'; expect(action.meetsRequirements(context)).toBe(false);
    });
    it('preserves unchecked legacy condition results and rejects a missing handler on execution', () => {
        const {player, action} = fixture({condition: () => 7, handler: undefined}); const context = action.createContext(player);
        expect(action.meetsRequirements(context)).toBe(7); expect(() => action.executeHandler(context)).toThrowError(TypeError);
    });
});
