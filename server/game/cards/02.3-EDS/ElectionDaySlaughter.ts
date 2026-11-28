import { requireContext, requireOpponent } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class ElectionDaySlaughter extends ActionCard {
    static code = '04021';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Election Day Slaughter',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: 'townsquare',
            message: context => this.game.addMessage('{0} plays {1} on {2}', context.player, this, context.target),
            handler: context => {
                if (this.game.getNumberOfPlayers() > 1) {
                    const opponent = requireOpponent(context.player);
                    this.game.promptForSelect(opponent, {
                        activePromptTitle: 'Select a dude to unboot',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.controller === opponent && !card.locationCard.isOutOfTown()),
                        cardType: 'dude',
                        gameAction: 'unboot',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.game.resolveGameAction(GameActions.unbootCard({ card: selectedCard }), context).thenExecute(() => {
                                this.game.addMessage('{0} unboots {1} in town as a preparation for {2}', player, selectedCard, this);
                            });
                            return true;
                        },
                        onCancel: player => {
                            this.game.addMessage('{0} does not unboot any dudes in town as a preparation for {1}', player, this);
                        },
                        source: this
                    });
                }
            },
            onSuccess: (job, jobContext) => {
                const context = requireContext(jobContext);
                if (this.game.getNumberOfPlayers() > 1) {
                    const opponent = requireOpponent(context.player);
                    this.game.promptForSelect(opponent, {
                        activePromptTitle: 'Select a dude to ace',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.controller === opponent && !card.locationCard.isOutOfTown()),
                        cardType: 'dude',
                        gameAction: 'ace',
                        numCards: 1,
                        mode: 'exactly',
                        onSelect: (player, cards) => {
                            if (!Array.isArray(cards)) {
                                throw new TypeError('Expected the job casualty selection');
                            }
                            const selectedCards = cards.map(requireDude);
                            this.game.resolveGameAction(GameActions.aceCard({ card: selectedCards[0] }), context).thenExecute(() => {
                                this.game.addMessage('{0} aces {1} in town as a result of {2}', player, selectedCards[0], this);
                            });
                            return true;
                        },
                        source: this
                    });
                }
            }
        });
    }
}
export = ElectionDaySlaughter;
