import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireCard, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import JobAction = require('../../jobaction.js');
class AntoinePeterson extends DudeCard {
    static code = '16008';
    setupCardAbilities() {
        this.reaction({
            title: 'React: Antoine Peterson',
            when: {
                onCardEntersPlay: event => event.card === this
            },
            target: {
                activePromptTitle: 'Select a Job action',
                cardCondition: {
                    location: 'discard pile',
                    controller: 'current',
                    condition: card => this.checkIfJobAction(card)
                },
                cardType: ['action'],
                ifAble: true
            },
            handler: context => {
                const chosenTarget = context.target ? requireCard(context.target) : undefined;
                const resolvedAbility = requireAbility(context);
                let foundJob: DrawCard | null | undefined = chosenTarget;
                if (!chosenTarget || !context.player.moveCardWithContext(chosenTarget, 'hand', context)) {
                    foundJob = null;
                }
                context.player.discardFromHand(1, discarded => {
                    if (foundJob) {
                        this.game.addMessage('{0} uses {1} to get {2} from discard pile and discards {3}', context.player, this, foundJob, discarded);
                    }
                    else {
                        this.game.addMessage('{0} uses {1} to discards {2}', context.player, this, discarded);
                    }
                }, {}, context);
                const bootedDudesAtHome = this.game.getDudesAtLocation(context.player.getOutfitCard().uuid, dude => dude.booted);
                if (bootedDudesAtHome.length) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Choose a dude to unboot',
                        cardCondition: card => isDudeCard(card) && (bootedDudesAtHome.includes(card)),
                        cardType: 'dude',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.game.resolveGameAction(GameActions.unbootCard({ card: selectedCard }), context);
                            this.game.resolveGameAction(GameActions.addBounty({ card: selectedCard, amount: 2 }), context);
                            this.game.addMessage('{0} uses {1} to unboot {2} and give them 2 bounty', player, this, selectedCard);
                            return true;
                        },
                        source: this
                    });
                }
            }
        });
    }
    checkIfJobAction(card: unknown) {
        if (!(card instanceof DrawCard) || card.getType() !== 'action') {
            return false;
        }
        return card.abilities.actions.some(action => {
            if (action instanceof JobAction) {
                return true;
            }
            return false;
        });
    }
}
export = AntoinePeterson;
