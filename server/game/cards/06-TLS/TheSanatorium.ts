import type Player = require('../../player.js');
import { requireContext, type DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import OutfitCard = require('../../outfitcard.js');
class TheSanatorium extends OutfitCard {
    static code = '10001';
    private abilityContext?: DudeScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: The Sanatorium',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.abilityContext = Object.assign(context, { target: chosenTarget });
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Choose an opposing dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller !== this.owner &&
                        card.isNearby(chosenTarget.gamelocation)),
                    cardType: 'dude',
                    onSelect: (player, card) => {
                        const selectedCard = requireDude(card);
                        this.game.promptWithMenu(player, this, {
                            activePrompt: {
                                menuTitle: `Choose bonus for ${chosenTarget.title}`,
                                buttons: [
                                    { text: '+1 Influence', method: 'sanatoriumBonus', arg: 'inf' },
                                    { text: '+1 Huckster skill', method: 'sanatoriumBonus', arg: 'huck' }
                                ]
                            },
                            source: this
                        });
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: selectedCard,
                            effect: [
                                ability.effects.modifyBullets(-1),
                                ability.effects.modifyValue(-1)
                            ]
                        }));
                        this.game.addMessage('{0} uses {1} to give {2} -1 bullets and -1 value', context.player, this, selectedCard);
                        return true;
                    }
                });
            }
        });
    }
    sanatoriumBonus(player: Player, arg: string) {
        const context = requireContext(this.abilityContext), abilityContext = requireAbility(context);
        if (arg === 'inf') {
            this.applyAbilityEffect(abilityContext, ability => ({
                match: context.target,
                effect: ability.effects.modifyInfluence(1)
            }));
            this.game.addMessage('{0} uses {1} to give {2} +1 influence', context.player, this, context.target);
        }
        if (arg === 'huck') {
            this.applyAbilityEffect(abilityContext, ability => ({
                match: context.target,
                effect: ability.effects.modifySkillRating('huckster', 1)
            }));
            this.game.addMessage('{0} uses {1} to give {2} +1 huckster skill', context.player, this, context.target);
        }
        return true;
    }
}
export = TheSanatorium;
