import { requireShootout, requireDude, requireOpponent, findOpponent, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class CurlyBillBrocius extends DudeCard {
    static code = '21034';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.traitReaction({
            when: {
                onDrawHandsRevealed: event => event.shootout &&
                    this.controller.getTotalRank() > requireOpponent(this.controller).getTotalRank()
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select your dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === this.controller),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.addBounty({ card: selectedCard }), context).thenExecute(() => {
                            this.game.addMessage('{0} increases bounty on {1} thanks to {2}', player, selectedCard, this);
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
        this.reaction({
            title: 'Curly Bill Brocius',
            when: {
                onShootoutCasualtiesStepStarted: () => this.isParticipating() &&
                    requireShootout(this.game).winner === this.controller &&
                    requireShootout(this.game).getPosseStat(this.controller, 'bounty') > requireShootout(this.game).getPosseStat(findOpponent(this.controller), 'bounty')
            },
            cost: ability.costs.bootSelf(),
            handler: context => {
                this.game.resolveGameAction(GameActions.increaseCasualties({
                    player: requireOpponent(context.player),
                    amount: 2
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to increase {2}\'s casualties by 2', context.player, this, context.player.getOpponent());
                });
            }
        });
    }
}
export = CurlyBillBrocius;
