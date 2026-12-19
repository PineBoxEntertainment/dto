import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class LawDogs extends OutfitCard {
    static code = '01002';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Law Dogs',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select dude to raise bounty',
                cardCondition: { location: 'play area' },
                cardType: 'dude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const promptTitle = 'Select dudes with combined influence greater than ' + chosenTarget.title + ' (' + chosenTarget.influence + ')';
                this.game.promptForSelect(context.player, {
                    activePromptTitle: promptTitle,
                    waitingPromptTitle: 'Waiting for opponent to select dudes',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === context.player &&
                        !card.booted),
                    cardType: 'dude',
                    gameAction: 'boot',
                    multiSelect: true,
                    numCards: 0,
                    onSelect: (player, cards) => {
                        if(!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireDude);
                        const totalInf = selectedCards.reduce(((memo, card) => memo + Number(card.influence)), 0);
                        if(totalInf <= Number(chosenTarget.influence)) {
                            return false;
                        }
                        const action = GameActions.simultaneously(selectedCards.map(card => GameActions.bootCard({ card: card })));
                        this.game.resolveGameAction(action, context).thenExecute(() => this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget })));
                        this.game.addMessage('{0} uses {1} to raise bounty on {2}', player, this, chosenTarget);
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = LawDogs;
