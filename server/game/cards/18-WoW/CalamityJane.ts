import { requireAbility, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class CalamityJane extends DudeCard {
    static code = '26027';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({ title: 'Shootout: Discard a club', playType: 'shootout', repeatable: true, limit: 1,
            cost: ability.costs.discardFromHand(card => card.suit === 'Clubs'),
            target: { activePromptTitle: 'Choose an opposing dude', cardType: 'dude', cardCondition: { location: 'play area', controller: 'opponent', participating: true } },
            handler: context => this.applyAbilityEffect(requireAbility(context), ability => ({ match: requireDude(context.target), effect: ability.effects.modifyBullets(-2) }))
        });
    }
}
export = CalamityJane;
