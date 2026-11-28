import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
// TODO M2 Tyx will be more difficult to implement as we have to check if he can be targeted before
// preventing to select hucksters. And that is only if the action is targeting one card.
// If there is more card, we cannot just prevent to target hucksters as they can be selected/targeted
// once Tyx is targeted. But we have to make sure hucksters are not targeted without the Tyx being also targeted.
// When implemented, just update the code to 01012
class Tyxarglenak extends DudeCard {
    static code = 'x01012x';
    private canLegacyTarget(context: object): boolean {
        // This synthetic card still uses the unfinished legacy target-selection API.
        const target = Reflect.get(context, 'targetBeingResolved');
        if (!target || typeof target !== 'object') {
            return false;
        }
        const selector = Reflect.get(target, 'selector');
        if (!selector || typeof selector !== 'object') {
            return false;
        }
        const canTarget = Reflect.get(selector, 'canTarget');
        return typeof canTarget === 'function' && !!Reflect.apply(canTarget, selector, [this, context]);
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.location === 'play area',
            match: card => isDudeCard(card) && card.hasKeyword('huckster') && card.gamelocation === this.gamelocation,
            effect: [
                ability.effects.cannotBeTargeted('opponent', context => this.canLegacyTarget(context) &&
                    context.source &&
                    context.source.getType() === 'action')
            ]
        });
    }
}
export = Tyxarglenak;
