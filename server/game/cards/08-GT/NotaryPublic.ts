import DrawCard = require('../../drawcard.js');
import { requireBoardCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class NotaryPublic extends DeedCard {
    static code = '14016';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Notary Public',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select Government or Public deed',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'any', condition: card => (card.owner === this.controller || card.controller === this.controller) &&
                        card.hasOneOfKeywords(['Government', 'Public']) &&
                        card instanceof DrawCard && this.isSameStreet(card) &&
                        !this.equals(card)
                },
                cardType: ['deed'],
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                if (chosenTarget.hasKeyword('Government')) {
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Select a dude to increase bounty',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area'),
                        cardType: 'dude',
                        gameAction: 'addBounty',
                        onSelect: (player, card) => {
                            const selectedCard = requireDude(card);
                            this.game.resolveGameAction(GameActions.addBounty({ card: selectedCard }), context);
                            this.game.addMessage('{0} uses {1} to boot {2} and increase bounty on {3}', player, this, chosenTarget, selectedCard);
                            return true;
                        }
                    });
                }
                if (chosenTarget.hasKeyword('Public')) {
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Select a dude to move',
                        waitingPromptTitle: 'Waiting for opponent to select dude',
                        cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.controller === context.player),
                        cardType: 'dude',
                        gameAction: 'moveDude',
                        onSelect: (player, dude) => {
                            const selectedDude = requireDude(dude);
                            this.game.promptForLocation(player, {
                                activePromptTitle: 'Select a location',
                                waitingPromptTitle: 'Waiting for opponent to select target location.',
                                onSelect: (player, location) => {
                                    this.game.resolveGameAction(GameActions.moveDude({
                                        card: selectedDude,
                                        targetUuid: requireBoardCard(location).uuid
                                    }), context);
                                    this.game.addMessage('{0} uses {1} to boot {2} and move {3} to {4}', player, this, chosenTarget, selectedDude, location);
                                    return true;
                                }
                            });
                            return true;
                        }
                    });
                }
            }
        });
    }
}
export = NotaryPublic;
