import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class GuidingWind extends SpellCard {
    static code = '20047';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Modify Bullets',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            difficulty: 8,
            target: {
                activePromptTitle: 'Select a dude',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: {
                    location: 'play area',
                    condition: card => isDudeCard(card) && (card.isOpposing() || !card.hasKeyword('Token'))
                },
                cardType: 'dude'
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                const newBullets = Number(chosenTarget.influence) > 3 ? 3 : Number(chosenTarget.influence);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setBullets(newBullets)
                }));
                this.game.addMessage('{0} uses {1} to set {2}\'s bullets to {3}', context.player, this, chosenTarget, newBullets);
            }
        });
    }
}
export = GuidingWind;
