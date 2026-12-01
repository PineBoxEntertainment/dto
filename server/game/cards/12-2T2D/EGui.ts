import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class EGui extends DudeCard {
    static code = '20006';
    setupCardAbilities() {
        this.reaction({
            title: 'React: E Gui',
            triggerBefore: true,
            when: {
                onCardDiscarded: event => event.card === this && event.isUpkeep &&
                    this.isAtDeed() && this.locationCard.owner !== this.controller
            },
            message: context => this.game.addMessage('{0} uses {1} to boot {2} and gain its production ({3} GR )', context.player, this, this.locationCard, requireCard(this.locationCard).production),
            handler: context => {
                const thisLocationCard = requireCard(this.locationCard);
                this.game.resolveGameAction(GameActions.bootCard({ card: thisLocationCard }), context);
                context.player.modifyGhostRock(Number(thisLocationCard.production));
            }
        });
    }
}
export = EGui;
