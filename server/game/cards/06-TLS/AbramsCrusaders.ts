import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import OutfitCard = require('../../outfitcard.js');
class AbramsCrusaders extends OutfitCard {
    static code = '10002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => true,
            match: card => card.location === 'play area' &&
                isDudeCard(card) &&
                card.hasKeyword('deputy') &&
                card.hasAttachmentWithKeywords(['melee', 'weapon']),
            effect: ability.effects.modifyBullets(1)
        });
        this.persistentEffect({
            condition: () => true,
            match: card => card.location === 'play area' &&
                isDudeCard(card) &&
                card.hasKeyword('deputy') &&
                card.hasAttachmentWithKeywords(['miracle']),
            effect: ability.effects.modifyInfluence(1)
        });
        this.action({
            title: 'Noon: Abram\'s Crusaders',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current'
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to deputize {2} (gains Deputy keyword)', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.addKeyword('deputy')
                }));
            }
        });
    }
}
export = AbramsCrusaders;
