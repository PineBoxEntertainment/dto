import { requireDude, requireContext, requireOpponent } from '../../types/cardScripts.js';
import type DrawCard = require('../../drawcard.js');
import type { VisibilityCard } from '../../types/visibility.js';
import { requireCard } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class FuntimeFreddy extends DudeCard {
    static code = '06001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction({
            title: 'React: Funtime Freddy',
            grifter: true,
            cost: ability.costs.bootSelf(),
            handler: context => {
                this.game.resolveGameAction(GameActions.aceCard({ card: this }), context);
                this.game.resolveGameAction(GameActions.search<typeof context>({
                    title: 'Select 2 different Hexes',
                    match: {
                        keyword: 'Hex',
                        type: 'spell',
                        condition: (card, context) => this.isNotAlreadySelected(card, context)
                    },
                    location: ['draw deck'],
                    numToSelect: 2,
                    mode: 'exactly',
                    message: {
                        format: '{player} aces {source} to search their draw deck and let opponent choose between {searchTarget}'
                    },
                    cancelMessage: {
                        format: '{player} aces {source} to search their draw deck, but does not select any Hex'
                    },
                    handler: hexChoices => {
                        if (!Array.isArray(hexChoices)) {
                            throw new TypeError('Expected two hex choices');
                        }
                        const selectedHexes = hexChoices;
                        const revealFunc = (card: VisibilityCard) => selectedHexes.some(hex => hex === card);
                        this.game.cardVisibility.addRule(revealFunc);
                        const choosingPlayer = this.game.getNumberOfPlayers() === 1 ? context.player : requireOpponent(context.player);
                        this.game.promptForSelect(choosingPlayer, {
                            activePromptTitle: 'Choose a card to ace',
                            waitingPromptTitle: 'Waiting for opponent to select card to ace',
                            cardCondition: card => selectedHexes.some(hex => hex === card),
                            onSelect: (player, hexToAce) => {
                                const selectedHexToAce = requireCard(hexToAce);
                                const hexToAttach = selectedHexes.reduce((keep, hex) => {
                                    return hex !== selectedHexToAce ? hex : keep;
                                });
                                this.game.resolveGameAction(GameActions.aceCard({ card: selectedHexToAce }), context).thenExecute(() => {
                                    this.game.addMessage('{0} chooses to ace {1} as a result of {2}\'s ability', player, selectedHexToAce, this);
                                    this.game.promptForSelect(context.player, {
                                        activePromptTitle: 'Select a dude for Hex',
                                        waitingPromptTitle: 'Waiting for opponent to select dude',
                                        cardCondition: card => card.location === 'play area' &&
                                            card.controller === this.controller &&
                                            card.hasKeyword('huckster'),
                                        cardType: 'dude',
                                        onSelect: (player, huckster) => {
                                            this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                                                playType: 'ability',
                                                abilitySourceType: 'card',
                                                targetParent: requireDude(huckster)
                                            }), player, hexToAttach);
                                            player.discardFromHand(1, discarded => this.game.addMessage('{0} discards {1} from their hand as a result of {2}\'s ability', player, discarded, this), {
                                                title: this.title
                                            }, context);
                                            return true;
                                        },
                                        source: this
                                    });
                                });
                                return true;
                            },
                            source: this
                        });
                        this.game.queueSimpleStep(() => {
                            this.game.cardVisibility.removeRule(revealFunc);
                            context.player.shuffleDrawDeck();
                        });
                    }
                }), context);
            }
        });
    }
    isNotAlreadySelected(card: DrawCard, context: {
        selectedCards?: unknown[];
    }) {
        const selectedCards = requireContext(context.selectedCards).map(requireCard);
        if (selectedCards.length === 0) {
            return true;
        }
        return !selectedCards.some(selectedCard => card.code === selectedCard.code);
    }
}
export = FuntimeFreddy;
