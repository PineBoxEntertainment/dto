import { requireCard } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class AmbroseDouglas extends DudeCard {
    static code = '14005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Ambrose Douglas',
            playType: ['noon'],
            cost: ability.costs.discardFromHand(),
            message: context => this.game.addMessage('{0} uses {1} and discards {2} to give himself +1 influence', context.player, this, context.costs.discardFromHand),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.modifyInfluence(1)
                }));
                if (requireCard(context.costs.discardFromHand).getType() === 'spell' || requireCard(context.costs.discardFromHand).hasKeyword('mystical')) {
                    this.game.promptForYesNo(context.player, {
                        title: 'Do you want to unboot your Outfit?',
                        onYes: player => {
                            this.game.resolveGameAction(GameActions.unbootCard({ card: player.requireOutfit() }), context);
                            player.requireOutfit().resetAbilities();
                            this.game.addMessage('{0} uses {1} to unboot {2} and reset its abilities', player, this, player.requireOutfit());
                        },
                        source: this
                    });
                }
            }
        });
    }
}
export = AmbroseDouglas;
