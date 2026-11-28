import { requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class BountyHunter extends ActionCard {
    static code = '01126';
    setupCardAbilities() {
        this.action({
            title: 'Bounty Hunter',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Select wanted dude to hunt',
                cardCondition: { location: 'play area', controller: 'opponent', wanted: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                let gunslinger = context.player.placeToken('Gunslinger', chosenTarget.gamelocation);
                if (chosenTarget.canBeCalledOut()) {
                    this.game.resolveGameAction(GameActions.callOut({
                        caller: gunslinger,
                        callee: chosenTarget,
                        isCardEffect: true,
                        canReject: false
                    }), context);
                    this.game.addMessage('{0} pays for a {1} to hunt {2}.', context.player, this, chosenTarget);
                }
                else {
                    this.game.resolveGameAction(GameActions.removeFromGame({ card: gunslinger }), context);
                    this.game.addMessage('{0} pays for a {1} to hunt {2}, but they cannot be called out', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = BountyHunter;
