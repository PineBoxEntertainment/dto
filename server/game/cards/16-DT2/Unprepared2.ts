import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class Unprepared2 extends ActionCard {
    static code = '24248';
    setupCardAbilities() {
        this.action({
            title: 'Unprepare a dude',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'any', participating: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to boot {2}, give them -1 bullets and prevent them from using abilities', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(-1),
                        ability.effects.cannotTriggerCardAbilities(ability => ability.isTriggeredAbility())
                    ]
                }));
            }
        });
        this.action({
            title: 'Unprepare up to 2 attachments on a dude',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'any', participating: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select up to 2 attachments',
                    waitingPromptTitle: 'Waiting for opponent to select attachments',
                    cardCondition: card => card instanceof DrawCard && card.location === 'play area' && card.parent === chosenTarget,
                    cardType: ['goods', 'spell', 'action'],
                    multiSelect: true,
                    numCards: 2,
                    onSelect: (player, cards) => {
                        if (!Array.isArray(cards)) {
                            throw new TypeError('This selection requires a card collection');
                        }
                        const selectedCards = cards.map(requireCard);
                        if (selectedCards && selectedCards.length > 0) {
                            player.bootCards(selectedCards, context);
                            this.applyAbilityEffect(resolvedAbility, ability => ({
                                match: selectedCards,
                                effect: [
                                    ability.effects.blankExcludingKeywords,
                                    ability.effects.setBullets(0),
                                    ability.effects.cannotTriggerCardAbilities()
                                ]
                            }));
                        }
                        this.game.addMessage('{0} uses {1} to boot {2}. These cards lose all traits, abilities, and bullet bonuses', context.player, this, selectedCards);
                        return true;
                    },
                    onCancel: () => {
                        this.game.addMessage('{0} uses {1} but does not select any attachments', context.player, this);
                    }
                });
            }
        });
    }
}
export = Unprepared2;
