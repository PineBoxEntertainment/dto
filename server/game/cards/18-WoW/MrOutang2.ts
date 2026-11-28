import { requireAbility, requireCard, requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class MrOutang2 extends DudeCard {
    static code = '26003';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Mr. Outang (Exp. 1)',
            playType: 'noon',
            ifCondition: () => this.locationCard.hasKeyword('saloon'),
            target: {
                activePromptTitle: 'Select a dude to call out',
                cardCondition: {controller: 'opponent', condition: card => card.canBeCalledOut() && card.gamelocation === this.gamelocation },
                cardType: ['dude'],
                gameAction: 'callout'
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.callOut({
                    caller: this,
                    callee: requireDude(context.target)
                }), context);
            }
        });
        this.action({
            title: 'Shootout: Mr. Outang (Exp. 1)',
            playType: 'shootout',
            cost: [
                ability.costs.boot(card => card.controller === this.controller && card.hasKeyword('saloon'))
            ],
            message: context =>
                this.game.addMessage('{0} uses {1}, booting {2} to get +1 bullets.', context.player, this, context.costs.boot),
            handler: context => {
                this.applyAbilityEffect(requireAbility(context), ability => ({
                    match: requireCard(context.target),
                    effect: ability.effects.modifyBullets(1)
                }));
            }
        });
    }
}

export = MrOutang2;
