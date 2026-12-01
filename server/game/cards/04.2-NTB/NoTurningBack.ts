import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class NoTurningBack extends ActionCard {
    static code = '07021';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Ace dude to gain GR',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a dude to ace',
                cardCondition: { location: 'play area', controller: 'current', condition: card => isDudeCard(card) && (card.owner === this.controller) },
                cardType: ['dude'],
                gameAction: 'ace'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} and aces {2} to gain GR equal to {2}\'s cost ({3})', context.player, this, chosenTarget, chosenTarget.cost);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.aceCard({ card: chosenTarget }), context).thenExecute(() => {
                    context.player.modifyGhostRock(Number(chosenTarget.cost));
                });
            }
        });
        this.action({
            title: 'Resolution: Ace dude to reduce casualties',
            playType: ['resolution'],
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Choose a dude to ace',
                    waitingPromptTitle: 'Waiting for opponent to choose a dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.controller === context.player && card.owner === context.player),
                    cardType: 'dude',
                    gameAction: 'ace',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.resolveGameAction(GameActions.aceCard({ card: selectedCard }), context).thenExecute(() => {
                            this.game.resolveGameAction(GameActions.decreaseCasualties({
                                player: player
                            }), context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1} and aces {2} to reduce casualties to 0', player, this, selectedCard);
                            });
                        });
                        return true;
                    },
                    source: this
                });
                this.game.promptForSelect(context.player, {
                    activePromptTitle: 'Choose a dude to get bonus',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' && card.isParticipating()),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: selectedCard,
                            effect: [
                                ability.effects.modifyBullets(2),
                                ability.effects.setAsStud()
                            ]
                        }));
                        this.game.addMessage('{0} uses {1} to make {2} a stud and give them +2 bullets', player, this, selectedCard);
                        return true;
                    },
                    source: this
                });
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    match: context.player,
                    effect: ability.effects.dudesCannotFlee()
                }));
                this.game.addMessage('{0}\'s dudes cannot flee this round because of {1}', context.player, this);
            }
        });
    }
}
export = NoTurningBack;
