import type Player = require('../../player.js');
import { requireDude, requireCards, requireContext } from '../../types/cardScripts.js';
import type { TechniquePullContext } from '../../types/techniques.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import GameActions = require('../../GameActions');
import TechniqueCard = require('../../techniquecard');
class FocusingChi extends TechniqueCard {
    static code = '13018';
    private abilityContext?: TechniquePullContext;
    setupCardAbilities() {
        this.traitReaction<CardScriptEvent<'onCardPulled'>>({
            location: 'being played',
            ignoreActionCosts: true,
            when: {
                onCardPulled: event => event.props.source && event.props.source.hasKeyword('technique') &&
                    event.card === this
            },
            handler: context => {
                const kfDude = requireDude(context.event.props.pullingDude);
                if (kfDude.booted) {
                    this.game.promptForYesNo(context.player, {
                        title: `Do you want to unboot ${kfDude.title}`,
                        onYes: player => {
                            this.game.resolveGameAction(GameActions.unbootCard({
                                card: kfDude
                            }), context).thenExecute(() => this.game.addMessage('{0}\'s dude {1} is unbooted thanks to {2}', player, kfDude, this));
                        },
                        source: this
                    });
                }
                this.game.resolveGameAction(GameActions.search<typeof context>({
                    title: 'Select up to 3 cards to discard',
                    topCards: 3,
                    location: ['draw deck'],
                    numToSelect: 3,
                    doNotShuffleDeck: true,
                    message: {
                        format: '{player} plays {source} and looks at top 3 cards of their deck to discard {searchTarget}'
                    },
                    cancelMessage: {
                        format: '{player} plays {source} and looks at top 3 cards of their deck, but does not discard any of them'
                    },
                    handler: (cards, searchContext) => {
                        context.player.discardCards(requireCards(cards), () => true, {}, searchContext);
                    }
                }), context);
            }
        });
        this.techniqueAction({
            title: 'Noon/Shootout: Focusing Chi',
            playType: ['noon', 'shootout'],
            onSuccess: (context) => {
                this.abilityContext = context;
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: 'Choose one option',
                        buttons: [
                            { text: 'Place on top of deck', method: 'focusingOption', arg: 'putOnTop' },
                            { text: 'Draw a card', method: 'focusingOption', arg: 'drawCard' }
                        ]
                    },
                    source: this
                });
            },
        });
    }
    focusingOption(player: Player, arg: string) {
        if (arg === 'putOnTop') {
            player.moveCardToTopOfDeck(this);
            this.game.addMessage('{0} uses {1} to put it on top of their deck', player, this);
        }
        if (arg === 'drawCard') {
            player.drawCardsToHand(1, requireContext(this.abilityContext)).thenExecute(() => this.game.addMessage('{0} uses {1} to draw a card', player, this));
        }
        return true;
    }
}
export = FocusingChi;
