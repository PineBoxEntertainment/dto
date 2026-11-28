import { requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import GameActions = require('../../GameActions/index.js');
class Coachwhip extends ActionCard {
    static code = '01115';
    setupCardAbilities() {
        this.action({
            title: 'Coachwhip!',
            playType: 'cheatin resolution',
            target: {
                choosingPlayer: 'thisIfLegal',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: 'dude',
                gameAction: () => {
                    if (this.game.shootout) {
                        return 'ace';
                    }
                    return 'boot';
                }
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                let action = null;
                if (this.game.shootout) {
                    action = 'ace';
                    this.game.resolveGameAction(GameActions.aceCard({ card: chosenTarget }), context);
                }
                else if (this.game.currentPhase === PhaseNames.Gambling) {
                    action = 'boot';
                    this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                }
                if (action) {
                    this.game.addMessage('{0} plays {1} to {2} {3}', context.player, this, action, chosenTarget);
                }
            },
        });
    }
}
export = Coachwhip;
