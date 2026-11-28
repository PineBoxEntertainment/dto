import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class FanninTheHammer extends ActionCard {
    static code = '22051';
    setupCardAbilities() {
        this.action({
            title: 'Fannin \' the Hammer',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: { location: 'play area', controller: 'current', participating: true },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    if (Number(chosenTarget.bullets) > 0) {
                        resolvedAbility.selectAnotherTarget(context.player, context, {
                            activePromptTitle: 'Select dudes',
                            waitingPromptTitle: 'Waiting for opponent to select dudes',
                            cardCondition: card => isDudeCard(card) && (card.controller !== this.controller && card.isParticipating()),
                            cardType: 'dude',
                            multiSelect: true,
                            numCards: Number(chosenTarget.bullets),
                            onSelect: (player, cards) => {
                                if (!Array.isArray(cards)) {
                                    throw new TypeError('This selection requires a card collection');
                                }
                                const selectedCards = cards.map(requireDude);
                                this.game.addMessage('{0} uses {1} and boots {2} to give {3} -1 bullets', context.player, this, chosenTarget, selectedCards);
                                this.applyAbilityEffect(resolvedAbility, ability => ({
                                    match: selectedCards,
                                    effect: ability.effects.modifyBullets(-1)
                                }));
                                const zeroBulletDudes = selectedCards.filter(card => card.getPrintedStat('bullets') === 0);
                                if (zeroBulletDudes.length > 0) {
                                    this.game.addMessage('{0} uses {1} to set {2} as draw', context.player, this, zeroBulletDudes);
                                    this.applyAbilityEffect(resolvedAbility, ability => ({
                                        match: zeroBulletDudes,
                                        effect: ability.effects.setAsDraw()
                                    }));
                                }
                                return true;
                            },
                            source: this
                        });
                    }
                    else {
                        this.game.addMessage('{0} uses {1} and boots {2}, but it does not have any effect', context.player, this, chosenTarget);
                    }
                });
            }
        });
    }
}
export = FanninTheHammer;
