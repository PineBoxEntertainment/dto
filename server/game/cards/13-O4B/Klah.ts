import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class Klah extends DudeCard {
    static code = '21016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Klah',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => card.parent === this &&
                    card.hasKeyword('sidekick'))
            ],
            target: {
                activePromptTitle: 'Choose your dude',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: true,
                    condition: card => isDudeCard(card) && (card.hasAttachmentWithKeywords(['sidekick']))
                },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to give {2} +1 bullets', context.player, this),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(1)
                }));
            }
        });
    }
}
export = Klah;
