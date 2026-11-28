import DrawCard = require('../../drawcard.js');
import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Disarm extends ActionCard {
    static code = '19039';
    setupCardAbilities() {
        this.action({
            title: 'Disarm',
            playType: ['cheatin resolution'],
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: { location: 'play area', controller: 'opponent' },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                if (chosenTarget.hasAttachment()) {
                    resolvedAbility.selectAnotherTarget(context.player, context, {
                        activePromptTitle: 'Select attachment',
                        waitingPromptTitle: 'Waiting for opponent to select attachment',
                        cardCondition: card => card instanceof DrawCard && card.parent === chosenTarget,
                        onSelect: (player, att) => {
                            const selectedAtt = requireCard(att);
                            if (this.game.shootout) {
                                if (selectedAtt.isUnique()) {
                                    this.game.resolveGameAction(GameActions.discardCard({ card: selectedAtt }), context).thenExecute(() => {
                                        this.game.addMessage('{0} uses {1} to discard {2}\'s attachment {3}', context.player, this, chosenTarget, selectedAtt);
                                    });
                                }
                                else {
                                    this.game.resolveGameAction(GameActions.aceCard({ card: selectedAtt }), context).thenExecute(() => {
                                        this.game.addMessage('{0} uses {1} to ace {2}\'s attachment {3}', context.player, this, chosenTarget, selectedAtt);
                                    });
                                }
                                this.game.resolveGameAction(GameActions.decreaseCasualties({ player: context.player }), context);
                            }
                            else {
                                this.game.resolveGameAction(GameActions.bootCard({ card: selectedAtt }), context).thenExecute(() => {
                                    this.game.addMessage('{0} uses {1} to boot {2}\'s attachment {3}', context.player, this, chosenTarget, selectedAtt);
                                });
                            }
                            return true;
                        },
                        source: this
                    });
                }
                this.game.queueSimpleStep(() => {
                    if (this.game.shootout) {
                        this.game.resolveGameAction(GameActions.decreaseCasualties({ player: context.player }), context).thenExecute(() => {
                            this.game.addMessage('{0} uses {1} to ignore all casualties this round', context.player, this);
                        });
                    }
                    if (!context.player.isCheatin()) {
                        resolvedAbility.selectAnotherTarget(context.player, context, {
                            activePromptTitle: 'Select your dude',
                            waitingPromptTitle: 'Waiting for opponent to select dude',
                            cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                                card.controller === context.player),
                            cardType: 'dude',
                            onSelect: (player, dude) => {
                                const selectedDude = requireDude(dude);
                                this.untilEndOfRound(resolvedAbility, ability => ({
                                    match: selectedDude,
                                    effect: [
                                        ability.effects.modifyBullets(2),
                                        ability.effects.setAsStud()
                                    ]
                                }));
                                this.game.addMessage('{0} uses {1} to give {2} +2 bullets and make them a stud', context.player, this, selectedDude);
                                return true;
                            },
                            source: this
                        });
                    }
                });
            }
        });
    }
}
export = Disarm;
