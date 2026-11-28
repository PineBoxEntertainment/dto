import { requireCard, requireBoardCard } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class F1Burch extends DudeCard {
    static code = '19019';
    setupCardAbilities() {
        this.reaction({
            title: 'React: F1 Burch',
            when: {
                onCardEntersPlay: event => event.card === this
            },
            handler: context => {
                this.game.promptForLocation(context.player, {
                    activePromptTitle: `Select where to move ${this.title}`,
                    waitingPromptTitle: 'Waiting for opponent to select location',
                    cardCondition: card => card.location === 'play area' &&
                        card.uuid !== this.gamelocation &&
                        !card.isOutOfTown() &&
                        this.game.getDudesAtLocation(card.uuid).some(dude => dude.controller === context.player),
                    onSelect: (player, location) => {
                        const selectedLocation = requireBoardCard(location);
                        this.game.resolveGameAction(GameActions.moveDude({
                            card: this,
                            targetUuid: selectedLocation.uuid
                        }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to move him to {2}', player, this, selectedLocation);
                            this.game.resolveGameAction(GameActions.search<typeof context>({
                                title: 'Select a Non-Unique and Non-Gadget goods',
                                match: {
                                    type: 'goods',
                                    condition: card => !card.hasKeyword('gadget') && !card.isUnique()
                                },
                                location: ['discard pile', 'hand'],
                                numToSelect: 1,
                                message: {
                                    format: '{player} plays {source} and searches their discard pile to puts {searchTarget} into play'
                                },
                                cancelMessage: {
                                    format: '{player} plays {source} and searches their discard pile, but does not find any Non-Unique and Non-Gadget goods'
                                },
                                handler: card => {
                                    this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                                        playType: 'ability',
                                        abilitySourceType: 'card',
                                        reduceAmount: 1,
                                        targetLocationUuid: this.gamelocation
                                    }, () => {
                                        this.game.addMessage('{0} uses {1} to put {2} into play reducing its cost by 1', context.player, this, card);
                                    }), context.player, requireCard(card));
                                }
                            }), context);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = F1Burch;
