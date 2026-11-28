import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class HartsTeaShoppe extends DeedCard {
    static code = '21040';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Hart\'s Tea Shoppe',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose opposing card',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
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
export = HartsTeaShoppe;
