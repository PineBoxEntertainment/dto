import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');

class MahpiyaViolet extends DudeCard {
    static code = '26015';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Mahpiya Violet',
            playType: 'shootout',
            cost: ability.costs.discardFromPlay(card =>
                card.location === 'play area' &&
                card.hasKeyword('spirit') &&
                card.parent?.owner === this.owner &&
                card.gamelocation === this.gamelocation
            ),
            handler: context => {
                this.applyAbilityEffect(requireAbility(context), ability => ({
                    match: this,
                    effect: [
                        ability.effects.modifyBullets(2),
                        ability.effects.setAsStud()
                    ]
                }));
            }
        });
    }
}

export = MahpiyaViolet;
