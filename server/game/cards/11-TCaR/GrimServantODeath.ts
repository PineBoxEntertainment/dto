import { requireShootout, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class GrimServantODeath extends ActionCard {
    static code = '19040';
    setupCardAbilities() {
        this.action({
            title: 'Grim Servant O\'Death',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: card => isDudeCard(card) && (!card.isParticipating() &&
                        card.isAtHome() && this.game.shootout &&
                        card.controller === requireShootout(this.game).opposingPlayer)
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.promptForYesNo(chosenTarget.controller, {
                    title: `Do you want to have ${chosenTarget.title} join the posse?`,
                    onYes: player => {
                        this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to lure {2} into posse, and {3} decides to join them', context.player, this, chosenTarget, player);
                        });
                    },
                    onNo: () => {
                        resolvedAbility.selectAnotherTarget(context.player, context, {
                            activePromptTitle: 'Select your dude',
                            waitingPromptTitle: 'Waiting for opponent to select card',
                            cardCondition: card => isDudeCard(card) && (card.isParticipating() && card.controller === context.player),
                            cardType: 'dude',
                            onSelect: (player, card) => {
                                const selectedCard = requireDude(card);
                                this.applyAbilityEffect(resolvedAbility, ability => ({
                                    match: selectedCard,
                                    effect: [
                                        ability.effects.setAsStud(),
                                        ability.effects.modifyBullets(2)
                                    ]
                                }));
                                this.game.addMessage('{0} uses {1}, but {2} decides not to join {3} to posse and therefore {4} becomes stud and gets +2 bullets', context.player, this, chosenTarget.controller, chosenTarget, selectedCard);
                                return true;
                            },
                            source: this
                        });
                        this.game.onceConditional('onHandResultDetermined', {
                            until: 'onShootoutRoundFinished',
                            condition: event => event.player === context.player.getOpponent() && event.player.isCheatin()
                        }, event => {
                            this.game.resolveGameAction(GameActions.increaseCasualties({
                                player: event.player,
                                amount: 2
                            }), context).thenExecute(() => {
                                this.game.addMessage('{0} will take 2 extra casualties as a punishment due to {1} for their cheatin\' hand', event.player, this);
                            });
                        });
                    },
                    source: this
                });
            }
        });
    }
}
export = GrimServantODeath;
