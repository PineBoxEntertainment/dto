import { requireDude, requireAbility } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class Consecration extends SpellCard {
    static code = '07017';
    setupCardAbilities() {
        this.spellAction({
            title: 'Consecration',
            playType: 'cheatin resolution',
            target: {
                activePromptTitle: 'Select your dude to Consecrate',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude']
            },
            difficulty: 7,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.untilEndOfRound(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(2),
                        ability.effects.modifyInfluence(2),
                        ability.effects.setAsStud()
                    ]
                }));
                this.game.addMessage('{0} uses {1} to increase {2}\'s bullets and influence by 2 and make them a stud', context.player, this, chosenTarget);
                /* Check if this is a shootout and if so, reduce casualties */
                if (this.game.shootout) {
                    this.game.resolveGameAction(GameActions.decreaseCasualties({
                        player: context.player,
                        amount: 3
                    }), context).thenExecute(() => {
                        this.game.addMessage('{0} also uses {1} to reduce their casualties by 3 this round', context.player, this);
                    });
                }
            },
        });
    }
}
export = Consecration;
