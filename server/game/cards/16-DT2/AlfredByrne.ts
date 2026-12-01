import { requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class AlfredByrne extends DudeCard {
    static code = '24044';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Afred Byrne',
            playType: ['noon'],
            cost: ability.costs.boot(card => card === this ||
                (card.parent === this && card.hasKeyword('hex'))),
            target: {
                activePromptTitle: 'Choose card to boot',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => card instanceof DrawCard && card.parent &&
                        card.gamelocation === this.gamelocation
                },
                gameAction: 'boot'
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
            }
        });
    }
}
export = AlfredByrne;
