import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');

class JettCanCega extends DudeCard {
    static code = '26013';
    setupCardAbilities() {
        this.reaction({
            title: 'Jett Can Cega',
            when: {
                onDudeLeftPosse: event => event.card === this
            },
            target: {
                activePromptTitle: 'Choose a card to boot in the opposing posse.',
                cardCondition: {
                    location: 'play area',
                    condition: card => card instanceof DudeCard && card.isInOpposingPosse() && !card.booted
                }
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(context.target) }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to boot {2} as he leaves the posse.', context.player, this, context.target);
                });
            }
        });
    }
}

export = JettCanCega;
