import { requireCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class LuckySkyBorne extends DudeCard {
    static code = '12007';
    entersPlay() {
        super.entersPlay();
        if (this.game.currentPhase === 'setup' && this.owner.hand.some(card => card.getType() === 'goods')) {
            this.game.promptForSelect(this.owner, {
                activePromptTitle: 'Select a goods',
                waitingPromptTitle: 'Waiting for opponent to select goods',
                cardCondition: card => card.location === 'hand',
                cardType: 'goods',
                autoSelect: true,
                onSelect: (player, card) => {
                    const selectedCard = requireCard(card);
                    if (selectedCard.hasKeyword('gadget')) {
                        player.shuffleDrawDeck();
                        this.game.addMessage('{0} shuffles their deck because {1} is inventing {2}', player, this, selectedCard);
                    }
                    player.attach(selectedCard, this, 'ability', () => true, this);
                    player.ghostrock -= Number(selectedCard.cost);
                    return true;
                }
            });
        }
    }
}
export = LuckySkyBorne;
