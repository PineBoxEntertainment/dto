import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class XiongWendyCheng extends DudeCard {
    static code = '01021';
    setupCardAbilities(ability: typeof AbilityDsl) {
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
            message: context => this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, context.target),
            handler: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context);
            }
        });
    }
}
export = XiongWendyCheng;
