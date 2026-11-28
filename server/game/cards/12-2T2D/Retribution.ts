import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class Retribution extends SpellCard {
    static code = '20045';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Retribution',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            difficulty: context => {
                const chosenTarget = requireDude(context.target);
                return Number(chosenTarget.value);
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.addMessage('{0} uses {1} and chooses to ace {2} if {3} reveals cheatin\' hand and {0} reveals a legal hand', context.player, this, chosenTarget, context.player.getOpponent());
                const eventHandler = () => {
                    if (!context.player.isCheatin() && context.player.getOpponent().isCheatin()) {
                        this.game.resolveGameAction(GameActions.aceCard({
                            card: chosenTarget,
                            canPrevent: false
                        }), context).thenExecute(() => {
                            this.game.addMessage('{0} aces {1} as a result of {2} (cannot be prevented)', context.player, chosenTarget, this);
                        });
                    }
                };
                this.game.once('onDrawHandsRevealed', eventHandler);
                this.game.once('onShootoutPhaseFinished', () => this.game.removeListener('onDrawHandsRevealed', eventHandler));
            },
        });
    }
}
export = Retribution;
