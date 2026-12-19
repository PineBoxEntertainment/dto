import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
import { requireDude, requireOpponent, requireCard } from '../../types/cardScripts.js';
class ThisIsAHoldup extends ActionCard {
    static code = '01137';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'This is a Holdup!',
            playType: ['noon'],
            cost: ability.costs.boot(card => isDudeCard(card) &&
                card.locationCard.owner !== card.controller),
            handler: context => {
                const bootedDude = requireDude(context.costs.boot);
                const robbedLocation = requireCard(bootedDude.locationCard);
                const robbedPlayer = requireOpponent(context.player);
                let robbedAmount = Number(robbedLocation.production);
                if(robbedAmount > robbedPlayer.ghostrock) {
                    robbedAmount = robbedPlayer.ghostrock;
                }
                context.player.modifyGhostRock(robbedAmount);
                robbedPlayer.modifyGhostRock(-robbedAmount);
                this.game.resolveGameAction(GameActions.addBounty({ card: bootedDude, amount: robbedAmount }), context);
                this.game.addMessage('{0} uses {1} to take {2} GR from {3}', context.player, this, robbedAmount, robbedPlayer);
            }
        });
    }
}
export = ThisIsAHoldup;
