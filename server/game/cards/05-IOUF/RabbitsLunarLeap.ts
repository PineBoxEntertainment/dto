import { requireContext, requireShootout, requireOpponent } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import TechniqueCard = require('../../techniquecard.js');
class RabbitsLunarLeap extends TechniqueCard {
    static code = '09039';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Rabbit\'s Lunar Leap',
            playType: ['shootout:join'],
            actionContext: { gameAction: 'joinPosse' },
            combo: context => {
                let myDudes = requireContext(requireShootout(this.game).getPosseByPlayer(this.controller)).getDudes();
                // this code is specific for Wang Men Wu who ignores Token dudes when checking for combo
                if (context.kfDude.code === '19005' && !context.kfDude.isAnyBlank()) {
                    myDudes = myDudes.filter(dude => !dude.isToken());
                }
                let oppDudes = requireContext(requireShootout(this.game).getPosseByPlayer(requireOpponent(this.controller))).getDudes();
                return myDudes.length <= oppDudes.length;
            },
            onSuccess: (context) => {
                this.game.resolveGameAction(GameActions.joinPosse({ card: context.kfDude }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to move {2} to posse', context.player, this, context.kfDude);
                });
                if (context.kfDude.booted) {
                    this.game.promptForYesNo(context.player, {
                        title: `Do you want to unboot ${context.kfDude.title}?`,
                        onYes: player => {
                            this.game.resolveGameAction(GameActions.unbootCard({ card: context.kfDude }), context);
                            this.game.addMessage('{0} uses {1} to unboot {2}', player, this, context.kfDude);
                        }
                    });
                }
            },
        });
    }
}
export = RabbitsLunarLeap;
