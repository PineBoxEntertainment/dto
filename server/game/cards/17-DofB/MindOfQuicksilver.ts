import { requirePull } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import TechniqueCard = require('../../techniquecard.js');
class MindOfQuicksilver extends TechniqueCard {
    static code = '25050';
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Noon: Mind of Quicksilver',
            playType: ['noon'],
            onSuccess: (context) => {
                context.player.drawCardsToHand(1, context);
                this.game.addMessage('{0} uses {1} to draw a card', context.player, this);
            },
        });
        this.techniqueAction({
            title: 'Shootout: Mind of Quicksilver',
            playType: ['shootout'],
            onSuccess: (context) => {
                this.game.resolveGameAction(GameActions.unbootCard({ card: context.kfDude }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, context.kfDude);
                });
                if (requirePull(context).pulledCard) {
                    // set the flag to prevent discarding of pulled card in abilityresolver
                    requirePull(context).doNotHandlePulledCard = true;
                    if (context.player.moveCardWithContext(requirePull(context).pulledCard, 'hand', context)) {
                        this.game.addMessage('{0} uses {1} to put pulled card {2} to hand', context.player, this, requirePull(context).pulledCard);
                    }
                    else {
                        context.player.handlePulledCard(requirePull(context).pulledCard);
                    }
                }
            },
        });
    }
}
export = MindOfQuicksilver;
