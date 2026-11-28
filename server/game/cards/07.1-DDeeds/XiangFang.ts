import { requireCard } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import PhaseNames = require('../../Constants/PhaseNames.js');
import DudeCard = require('../../dudecard.js');
class XiangFang extends DudeCard {
    static code = '11004';
    setupCardAbilities() {
        this.traitReaction({
            when: {
                onCardEntersPlay: event => event.card === this
            },
            message: context => this.game.addMessage('{0} gains {1} GR thanks to the {2}', context.player, requireCard(this.locationCard).production, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                context.player.modifyGhostRock(Number(requireCard(this.locationCard).production));
                // Preserve the legacy function-reference check; a card-rule repair is separate.
                if (Boolean(this.isAtHome) || (this.locationCard.getType() === 'deed' && this.locationCard.owner !== context.player)) {
                    this.untilEndOfPhase(resolvedAbility, ability => ({
                        match: requireCard(this.locationCard),
                        effect: ability.effects.setProduction(0)
                    }), PhaseNames.Upkeep);
                    this.game.addMessage('{0} uses {1} to set {2}\'s production to 0', context.player, this, this.locationCard);
                }
            }
        });
    }
}
export = XiangFang;
