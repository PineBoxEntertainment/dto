import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class WinonaReinBreaker extends DudeCard {
    static code = '22030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Winona Rein-Breaker',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(1)
            ],
            target: {
                activePromptTitle: 'Choose Sidekick to discard',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    keyword: 'sidekick'
                },
                gameAction: 'discard'
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to discard {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = WinonaReinBreaker;
