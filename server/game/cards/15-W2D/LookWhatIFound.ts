import { requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class LookWhatIFound extends ActionCard {
    static code = '23048';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Look What I Found!',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose non-Unique Weapon',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'discard pile',
                    controller: 'current',
                    condition: card => card.hasKeyword('weapon') && !card.isUnique()
                }
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select your dude to receive weapon',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.isParticipating() &&
                        card.controller === context.player),
                    cardType: 'dude',
                    onSelect: (player, dude) => {
                        const selectedDude = requireDude(dude);
                        this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                            playType: 'ability',
                            abilitySourceType: 'card',
                            targetParent: selectedDude
                        }, () => {
                            resolvedAbility.selectAnotherTarget(context.player, context, {
                                activePromptTitle: 'Select a card to boot',
                                waitingPromptTitle: 'Waiting for opponent to select card',
                                cardCondition: card => card instanceof DrawCard && card.parent === selectedDude &&
                                    (card === chosenTarget || card.hasKeyword('sidekick')),
                                gameAction: 'boot',
                                autoSelect: true,
                                onSelect: (player, cardToBoot) => {
                                    this.game.resolveGameAction(GameActions.bootCard({ card: requireCard(cardToBoot) }), context).thenExecute(() => {
                                        this.game.addMessage('{0} uses {1} and boots {2} to attach {2} to {3}', player, this, cardToBoot, chosenTarget, selectedDude);
                                    });
                                    return true;
                                },
                                source: this
                            });
                        }), player, chosenTarget);
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = LookWhatIFound;
