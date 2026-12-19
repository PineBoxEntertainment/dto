import StandardActions = require('../../server/game/PlayActions/StandardActions.js');
import Validity = require('../../server/game/AttachmentValidityCheck.js');
import type DrawCard = require('../../server/game/drawcard.js');
import type Game = require('../../server/game/game.js');
import type {StandardPlayContext} from '../../server/game/types/standardPlay.js';
export function standardPlay(card: DrawCard, context: StandardPlayContext, game: Game) {
    const action = StandardActions.shoppin(card);
    action.meetsRequirements(context);
    StandardActions.putIntoPlayWithReduction(2, 1, event => event.card.modifyGhostRock(1));
    StandardActions.putIntoPlay({playType: 'ability', abilitySourceType: 'card',
        targetProperties: {cardCondition: card => card.uuid === context.source.uuid}});
    const piles: Map<typeof card.owner, DrawCard[]> = new Validity(game).groupAttachmentsByOwner([card]);
    // @ts-expect-error Reduction amounts must be numeric.
    StandardActions.putIntoPlayWithReduction('two');
    // @ts-expect-error Callback events retain their payload fields.
    StandardActions.putIntoPlayAtLocation('home', event => event.missing);
    // @ts-expect-error Target callbacks use the physical-card/board-target union.
    StandardActions.putIntoPlay({playType: 'ability', abilitySourceType: 'card', targetProperties: {cardCondition: card => card.missing}});
    void piles;
}
