import { requireDude, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class SoulBlast2 extends SpellCard {
    static code = '24181';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Soul Blast',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude whose soul to blast',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            difficulty: context => {
                const chosenTarget = requireDude(context.target);
                return Number(chosenTarget.getGrit(context));
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                if (Number(context.totalPullValue) - 6 >= Number(context.difficulty)) {
                    this.game.resolveGameAction(GameActions.aceCard({ card: chosenTarget }), context)
                        .thenExecute(() => this.game.addMessage('{0} uses {1} to ace {2}', context.player, this, chosenTarget));
                }
                else {
                    requireShootout(this.game).sendHome(chosenTarget, context)
                        .thenExecute(() => this.game.addMessage('{0} uses {1} to send {2} home', context.player, this, chosenTarget));
                }
            },
            onFail: (context) => {
                this.game.resolveGameAction(GameActions.bootCard({ card: requireDude(this.parent) }), context)
                    .thenExecute(() => this.game.addMessage('{0} boots {1} as a result of failed {2}', context.player, this.parent, this));
            },
        });
    }
}
export = SoulBlast2;
