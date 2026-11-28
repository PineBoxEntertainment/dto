import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class DeliberateInfection extends ActionCard {
    static code = '12021';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            condition: () => isDudeCard(this.parent),
            effect: [
                ability.effects.modifyUpkeep(1),
                ability.effects.modifyInfluence(-1)
            ]
        });
        this.action({
            title: 'Deliberate Infection',
            playType: 'cheatin resolution',
            condition: () => !this.parent,
            target: {
                choosingPlayer: 'thisIfShootout',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: 'dude'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} plays {1} on {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                context.player.attach(this, chosenTarget, 'ability', () => {
                    this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context);
                });
            },
        });
    }
}
export = DeliberateInfection;
