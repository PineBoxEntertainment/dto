import DudeCard = require('../../server/game/dudecard.js');
import DrawCard = require('../../server/game/drawcard.js');
import TownsquareCard = require('../../server/game/townsquarecard.js');
import type Player = require('../../server/game/player.js');
import type {NumericStat} from '../../server/game/types/physicalCards.js';

function dudeContracts(dude: DudeCard, square: TownsquareCard, player: Player) {
    const snapshot: DudeCard = dude.createSnapshot();
    const grit: NumericStat = dude.getGrit();
    dude.registerEvents(['setupDudeCardAbilities']);
    // @ts-expect-error Definitions cannot name a nonexistent subtype handler.
    dude.registerEvents(['missingDudeHandler']);
    dude.action({handler: context => {
        const source: DrawCard = context.source;
        const actingPlayer: Player = context.player;
        if(context.target instanceof DudeCard) {
            context.target.getSkillRating('huckster');
        }
        context.target = square;
        // @ts-expect-error Town Square can be a target, but cannot supply a physical ability.
        context.source = square;
        return {source, actingPlayer};
    }});
    dude.job({onSuccess: (job, context) => context?.source.uuid === job.mark.uuid});
    return {snapshot, grit, player};
}
void dudeContracts;
