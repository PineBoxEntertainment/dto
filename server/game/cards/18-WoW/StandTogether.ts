import DudeCard = require('../../dudecard.js');
import { requireCard, requireCards, requireDude } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');

class StandTogether extends ActionCard {
    static code = '26060';

    setupCardAbilities() {
        this.action({
            title: 'Stand Together',
            playType: 'shootout',
            target: {
                activePromptTitle: 'Choose your dude.',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DudeCard && card.isParticipating() && !card.booted
                },
                cardType: 'dude'
            },
            handler: context => {
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select ' + requireDude(context.target).influence + ' dudes to unboot.',
                    waitingPromptTitle: 'Waiting for opponent to select dudes to unboot.',
                    cardCondition: card => card instanceof DudeCard && card.isParticipating() && card.booted && card.controller === requireCard(context.target).controller,
                    cardType: 'dude',
                    multiSelect: true,
                    numCards: requireDude(context.target).influence ?? 0,
                    onSelect: (p, cards) => {
                        const action = GameActions.simultaneously(
                            requireCards(cards).map(card => GameActions.unbootCard({ card: card }))
                        );
                        this.game.resolveGameAction(action, context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to unboot {2} because of {3}.', context.player, this, cards, context.target);
                        });
                        return true;
                    }
                });
            }
        });
    }
}

export = StandTogether;
