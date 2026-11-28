import { requireDude, requireCard } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import ActionCard = require('../../actioncard.js');
import {TownSquareUUID} from '../../Constants/index.js';
import GameActions = require('../../GameActions/index.js');
import RemoveFromPosse = require('../../GameActions/RemoveFromPosse.js');
class AnyPortInAStorm extends ActionCard {
    static code = '25056';
    setupCardAbilities() {
        this.reaction<CardScriptEvent<'onDudeSentHome'>>({
            title: 'Any Port in a Storm',
            triggerBefore: true,
            when: {
                onDudeSentHome: event => event.options.isAfterJob || event.options.reason === 'fleeing' || event.options.reason === 'callout_reject'
            },
            handler: context => {
                context.replaceHandler(event => {
                    this.game.promptForLocation(context.player, {
                        activePromptTitle: `Select where ${requireDude(event.card).title} should move instead`,
                        waitingPromptTitle: 'Waiting for opponent to select location',
                        cardCondition: {
                            location: 'play area',
                            // Legacy selector ignores owner metadata.
                            condition: card => card.uuid !== TownSquareUUID && !card.isOutOfTown()
                        },
                        cardType: 'deed',
                        onSelect: (player, location) => {
                            const selectedLocation = requireCard(location);
                            player.moveDude(requireDude(event.card), selectedLocation.uuid, event.options);
                            if (event.options.isAfterJob || event.options.reason === 'fleeing') {
                                if (!event.thenAttachEvent) {
                                    throw new TypeError('This reaction requires an attachable event');
                                }
                                event.thenAttachEvent(RemoveFromPosse.createEvent({ card: requireDude(event.card), context: event.options.context }));
                            }
                            let didUnboot = false;
                            if (player.getSpendableGhostRock() > 0) {
                                context.game.promptForYesNo(player, {
                                    title: `Do you want to pay 1 GR to unboot ${event.card.title} ?`,
                                    onYes: () => {
                                        player.spendGhostRock(1);
                                        this.game.resolveGameAction(GameActions.unbootCard({ card: event.card }), context);
                                        didUnboot = true;
                                    },
                                    source: this
                                });
                            }
                            this.game.queueSimpleStep(() => {
                                const suffix = didUnboot ? ' and pays 1 GR to unboot {2}' : '';
                                this.game.addMessage('{0} uses {1} to move {2} to {3} instead of going home' + suffix, player, this, event.card, selectedLocation);
                            });
                            return true;
                        }
                    });
                });
            }
        });
    }
}
export = AnyPortInAStorm;
