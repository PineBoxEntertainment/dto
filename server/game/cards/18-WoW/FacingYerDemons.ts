import DrawCard = require('../../drawcard.js');
import { requireAbility, requireCard } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');

class FacingYerDemons extends ActionCard {
    static code = '26057';

    setupCardAbilities() {
        this.action({
            title: 'Facing Yer Demons',
            playType: 'noon',
            target: {
                activePromptTitle: 'Select a dude with no attachments.',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DrawCard && card.controller === this.controller && card.attachments.length === 0
                },
                cardType: 'dude'
            },
            handler: context => {
                this.applyAbilityEffect(requireAbility(context), ability => ({
                    match: requireCard(context.target),
                    effect: [
                        ability.effects.modifyBullets(2)
                    ]
                }));
                this.game.addMessage('{0} uses {1} to give {2} +2 bullets.', context.player, this, context.target);
                this.game.addAlert('warning', '{0}\'s effect for callout discard cost is currently unimplemented.', this);
            }
        });
    }
}

export = FacingYerDemons;
