import DudeCard = require('../../dudecard.js');
import { requireCards, requireDude, requireDudes } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');

class IllCoverYerBacks extends ActionCard {
    static code = '26055';

    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'I\'ll Cover Yer Backs!',
            playType: 'resolution',
            cost: ability.costs.boot({
                type: 'dude',
                location: 'play area',
                controller: 'current',
                condition: card => card.isParticipating()
            }),
            handler: context => {
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Select dudes to send home booted.',
                    waitingPromptTitle: 'Waiting for opponent to select dudes to send home booted.',
                    cardCondition: card => card instanceof DudeCard && card.isParticipating() &&
                        card.controller === requireDude(context.costs.boot).controller &&
                        card !== context.costs.boot,
                    cardType: 'dude',
                    multiSelect: true,
                    numCards: 2,
                    onSelect: (player, coveredDudes) => {
                        const action = GameActions.simultaneously(
                            requireDudes(coveredDudes).map(card => GameActions.sendHome({ card: card, options: { needToBoot: true } }))
                        );
                        this.game.resolveGameAction(action, context).thenExecute(() => {
                            if(requireDudes(coveredDudes).filter(card => (card.getGrit(context) ?? 0) < (requireDude(context.costs.boot).getGrit(context) ?? 0)).length > 0) {
                                this.game.promptForSelect(context.player, {
                                    activePromptTitle: 'Select a dude to unboot.',
                                    waitingPromptTitle: 'Waiting for opponent to unboot a dude.',
                                    cardCondition: card => requireCards(coveredDudes).some(covered => covered === card) &&
                                        (card.getGrit(context) ?? 0) < (requireDude(context.costs.boot).getGrit(context) ?? 0),
                                    cardType: 'dude',
                                    onSelect: (player, unbootDude) => {
                                        this.game.resolveGameAction(GameActions.unbootCard({ card: requireDude(unbootDude) }), context);
                                        this.game.addMessage('{0} uses {1}, booting {2} to send {3} home booted and then unboot {4}.',
                                            player, this, context.costs.boot, coveredDudes, unbootDude);
                                        return true;
                                    }
                                });
                            } else {
                                this.game.addMessage('{0} uses {1}, booting {2} to send {3} home booted.',
                                    player, this, context.costs.boot, coveredDudes);
                            }
                        });
                        return true;
                    }
                });
            }
        });
    }
}

export = IllCoverYerBacks;
