import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');
class JonahsAlliance extends OutfitCard {
    static code = '21006';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Jonah\'s Alliance',
            playType: ['noon'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.boot(card => isDudeCard(card) &&
                    !card.isAtHome())
            ],
            message: context => this.game.addMessage('{0} uses {1} and chooses {2} who becomes stud, uses bullets to control deeds and gains 2 bounty', context.player, this, requireDude(context.costs.boot)),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(context.costs.boot),
                    effect: [
                        ability.effects.setAsStud(),
                        ability.effects.determineControlByBullets()
                    ]
                }));
                this.game.resolveGameAction(GameActions.addBounty({
                    card: requireDude(context.costs.boot),
                    amount: 2,
                    maxAmount: 4
                }), context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a hex',
                    waitingPromptTitle: 'Waiting for opponent to select hex',
                    cardCondition: card => card.location === 'play area' &&
                        card.controller === this.controller &&
                        card.getType() === 'spell' &&
                        card.isHex(),
                    gameAction: 'boot',
                    onSelect: (player, hex) => {
                        const selectedHex = requireCard(hex);
                        this.game.resolveGameAction(GameActions.bootCard({ card: selectedHex }), context).thenExecute(() => {
                            resolvedAbility.selectAnotherTarget(player, context, {
                                activePromptTitle: 'Select an attachment to blank',
                                waitingPromptTitle: 'Waiting for opponent to select attachment',
                                cardCondition: card => card instanceof DrawCard && card.location === 'play area' &&
                                    card.parent && card.parent.gamelocation === requireDude(context.costs.boot).gamelocation,
                                onSelect: (player, attachment) => {
                                    this.applyAbilityEffect(resolvedAbility, ability => ({
                                        match: requireCard(attachment),
                                        effect: [
                                            ability.effects.blankExcludingKeywords,
                                            ability.effects.bulletBonusBlank,
                                            ability.effects.cannotTriggerCardAbilities()
                                        ]
                                    }));
                                    this.game.addMessage('{0} uses {1} and boots {2} to remove all traits, bullet bonuses and abilities from {3}', player, this, selectedHex, attachment);
                                    return true;
                                },
                                source: this
                            });
                        });
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = JonahsAlliance;
