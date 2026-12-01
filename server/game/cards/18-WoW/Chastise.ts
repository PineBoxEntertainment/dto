import { requireAbility, requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class Chastise extends SpellCard {
    static code = '26047';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({ title: 'Noon: Chastise a wanted dude', playType: 'noon', cost: ability.costs.bootSelf(), difficulty: 9,
            target: { activePromptTitle: 'Choose a nearby wanted dude', cardType: 'dude', cardCondition: { location: 'play area', wanted: true, condition: card => isDudeCard(card) && card.isNearby(this.gamelocation) } },
            onSuccess: context => this.applyAbilityEffect(requireAbility(context), ability => ({ targetController: 'any', match: requireDude(context.target), effect: [ability.effects.modifyInfluence(-1), ability.effects.modifyBullets(-1)] }))
        });
    }
}
export = Chastise;
