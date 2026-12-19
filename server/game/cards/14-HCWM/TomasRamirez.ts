import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class TomasRamirez extends DudeCard {
    static code = '22025';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Tomas Ramirez',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.parent &&
                card.parent === this &&
                card.hasKeyword('hex'), 'discard'),
            target: {
                activePromptTitle: 'Choose a weapon to discard',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: card => card.hasKeyword('weapon')
                },
                gameAction: 'discard'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                context.player.pullForSkill(chosenTarget.value, 'huckster', {
                    successHandler: context => {
                        const chosenTarget = requireCard(context.target);
                        this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
                        this.game.resolveGameAction(GameActions.discardCard({ card: requireCard(context.costs.boot) }), context);
                        this.game.addMessage('{0} uses {1} to discard {2} and {3}', context.player, this, context.costs.boot, chosenTarget);
                    },
                    pullingDude: this,
                    source: this
                }, context);
            }
        });
    }
}
export = TomasRamirez;
