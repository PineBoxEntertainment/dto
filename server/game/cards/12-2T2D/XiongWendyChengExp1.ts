import { requireDude } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class XiongWendyChengExp1 extends DudeCard {
    static code = '20021';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'opponent',
            condition: () => true,
            match: card => card.location === 'play area' &&
                isDudeCard(card) &&
                card.isWanted() &&
                card.gamelocation === this.gamelocation,
            effect: ability.effects.modifyValue(-2)
        });
        this.action({
            title: 'Xiong "Wendy" Cheng',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true
                },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context);
                if (chosenTarget.bounty > Number(chosenTarget.getGrit(context))) {
                    this.game.resolveGameAction(GameActions.discardCard({ card: chosenTarget }), context).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to send {2} home booted and discards them', context.player, this, chosenTarget);
                    });
                }
                else {
                    this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = XiongWendyChengExp1;
