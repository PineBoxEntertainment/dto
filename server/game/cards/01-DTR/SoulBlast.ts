import { requireDude, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class SoulBlast extends SpellCard {
    static code = '01100';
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
                const shootout = requireShootout(this.game);
                if (Number(context.totalPullValue) - 6 >= Number(context.difficulty)) {
                    this.game.resolveGameAction(GameActions.aceCard({ card: chosenTarget }), context)
                        .thenExecute(() => this.game.addMessage('{0} uses {1} to ace {2}', context.player, this, chosenTarget));
                }
                else {
                    shootout.sendHome(chosenTarget, context)
                        .thenExecute(() => this.game.addMessage('{0} uses {1} to send {2} home', context.player, this, chosenTarget));
                }
            },
            onFail: (context) => {
                requireShootout(this.game).sendHome(requireDude(this.parent), context)
                    .thenExecute(() => this.game.addMessage('{0} sends {1} home as a result of failed {2}', context.player, this.parent, this));
            },
        });
    }
}
export = SoulBlast;
