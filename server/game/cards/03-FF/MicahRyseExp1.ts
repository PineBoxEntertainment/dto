import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MicahRyseExp1 extends DudeCard {
    static code = '05007';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Micah Ryse (Exp.1)',
            playType: ['shootout'],
            cost: ability.costs.boot({
                type: ['spell', 'goods'],
                condition: card => card.parent === this && (card.isHex() || card.hasKeyword('mystical'))
            }),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            message: context => this.game.addMessage('{0} uses {1} to give {2} -3 value', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyValue(-3)
                }));
            }
        });
    }
}
export = MicahRyseExp1;
