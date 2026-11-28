import { findOpponent, requireShootout, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class SheriffEliWaters extends DudeCard {
    static code = '19012';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && this.isParticipating(),
            match: this,
            effect: ability.effects.dynamicBullets(() => this.getEliBonus())
        });
        this.traitReaction({
            when: {
                onDrawHandsRevealed: () => findOpponent(this.controller)?.isCheatin()
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.promptForYesNo(context.player, {
                    title: `Do you want to move ${this.title}?`,
                    onYes: player => {
                        resolvedAbility.selectAnotherTarget(player, context, {
                            activePromptTitle: 'Select a wanted dude to move to',
                            waitingPromptTitle: 'Waiting for opponent to select wanted dude',
                            cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                                card.isWanted()),
                            cardType: 'dude',
                            onSelect: (player, card) => {
                                const selectedCard = requireDude(card);
                                this.game.resolveGameAction(GameActions.moveDude({ card: this, targetUuid: selectedCard.gamelocation }), context).thenExecute(() => {
                                    if (this.game.shootout && selectedCard.getGameLocation() === requireShootout(this.game).shootoutLocation) {
                                        this.game.promptForYesNo(player, {
                                            title: `Do you want ${this.title} to join posse?`,
                                            onYes: player => {
                                                this.game.resolveGameAction(GameActions.joinPosse({ card: this }), context).thenExecute(() => {
                                                    this.game.addMessage('{0} moves {1} to {2}\'s location and joins the shootout as a result of his trait', player, this, selectedCard);
                                                });
                                            },
                                            onNo: player => {
                                                this.game.addMessage('{0} moves {1} to {2}\'s location as a result of his trait', player, this, selectedCard);
                                            },
                                            source: this
                                        });
                                    }
                                    else {
                                        this.game.addMessage('{0} moves {1} to {2}\'s location as a result of his trait', player, this, selectedCard);
                                    }
                                });
                                return true;
                            },
                            source: this
                        });
                    },
                    source: this
                });
            }
        });
    }
    getEliBonus() {
        if (!this.game.shootout) {
            return 0;
        }
        const oppPosse = requireShootout(this.game).getPosseByPlayer(findOpponent(this.controller));
        if (!oppPosse) {
            return 0;
        }
        const maxBounty = oppPosse.getDudes().reduce((max, dude) => dude.bounty > max ? dude.bounty : max, 0);
        return maxBounty > 4 ? 4 : maxBounty;
    }
}
export = SheriffEliWaters;
