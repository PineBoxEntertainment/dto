import { requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class UnderTheWeather extends ActionCard {
    static code = '05036';
    setupCardAbilities() {
        this.action({
            title: 'Under the Weather',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a dude who is Under the Weather',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'any' },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const health = Number(chosenTarget.getGrit(context));
                context.player.pull((pulledCard, pulledValue) => {
                    if (Number(pulledValue) >= health) {
                        this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                        if (Number(pulledValue) >= (health + 6)) {
                            this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context);
                            this.game.addMessage('{0} plays {1} on {2} who goes home booted', context.player, this, chosenTarget);
                        }
                        else {
                            this.game.addMessage('{0} plays {1} on {2} who boots', context.player, this, chosenTarget);
                        }
                    }
                    else {
                        this.game.addMessage('{0} plays {1} on {2} who shrugs it off', context.player, this, chosenTarget);
                    }
                }, true, { context });
            }
        });
    }
}
export = UnderTheWeather;
