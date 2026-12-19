import { requireAbility, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
class MrOutang2 extends DudeCard {
    static code = '26003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Call out at a Saloon', playType: 'noon',
            condition: () => this.locationCard.hasKeyword('Saloon'),
            target: { activePromptTitle: 'Choose a dude to call out', cardType: 'dude', gameAction: 'callout',
                cardCondition: { location: 'play area', controller: 'opponent', condition: card => card.gamelocation === this.gamelocation } },
            handler: context => this.game.resolveGameAction(GameActions.callOut({ caller: this, callee: requireDude(context.target) }), context)
        });
        this.action({
            title: 'Shootout: Boot a Saloon', playType: 'shootout',
            cost: ability.costs.boot(card => card.getType() === 'deed' && card.controller === this.controller && card.hasKeyword('Saloon')),
            handler: context => this.applyAbilityEffect(requireAbility(context), ability => ({ match: this, effect: ability.effects.modifyBullets(1) }))
        });
    }
}
export = MrOutang2;
