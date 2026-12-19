import { requireAbility, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class GabriellePerivale extends DudeCard {
    static code = '26011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Boot Mystical goods', playType: 'shootout',
            cost: ability.costs.boot(card => card.parent === this && card.getType() === 'goods' && card.hasKeyword('Mystical')),
            target: { activePromptTitle: 'Choose an opposing dude', cardType: 'dude', cardCondition: { location: 'play area', controller: 'opponent', participating: true } },
            handler: context => this.applyAbilityEffect(requireAbility(context), ability => ({ match: requireDude(context.target),
                effect: [ability.effects.modifyBullets(-Number(this.bullets)), ability.effects.modifyInfluence(-Number(this.influence))] }))
        });
    }
}
export = GabriellePerivale;
