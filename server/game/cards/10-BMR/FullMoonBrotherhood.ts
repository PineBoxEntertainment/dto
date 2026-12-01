import type Player = require('../../player.js');
import {requireContext, type ScriptContext} from '../../types/cardScripts.js';
import {requireDude, requireAbility} from '../../types/cardScripts.js';
import {isDudeCard} from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import OutfitCard = require('../../outfitcard.js');

class FullMoonBrotherhood extends OutfitCard {
    static code = '18003';
    private abilityContext?: ScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon: Full Moon Brotherhood',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (!card.isToken() &&
                        this.owner.cardsInPlay.some(cardInPlay => isDudeCard(cardInPlay) &&
                            cardInPlay.isAdjacent(card.gamelocation)))
                },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} on {2} who loses all traits, cannot move via card effects, ' +
                    'and cannot refuse callouts', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);

                this.abilityContext = context;
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.traitBlank,
                        ability.effects.cannotBeMovedViaCardEffects(),
                        ability.effects.cannotRefuseCallout()
                    ]
                }));
                const eventHandler = () => {
                    this.game.promptWithMenu(context.player, this, {
                        activePrompt: {
                            menuTitle: 'Choose one',
                            buttons: [
                                { text: 'Draw 2 cards', method: 'fmbBonus', arg: 'draw' },
                                { text: 'Gain 2 GR', method: 'fmbBonus', arg: 'gainGR' }
                            ]
                        },
                        source: this
                    });
                };
                this.game.onceConditional('onCardLeftPlay', {
                    condition: event => event.card === chosenTarget
                }, () => eventHandler());
                this.game.once('onRoundEnded', () => this.game.removeListener('onCardLeftPlay', eventHandler));
            }
        });
    }

    fmbBonus(player: Player, arg: string) {
        if(arg === 'draw') {
            player.drawCardsToHand(2, requireContext(this.abilityContext));
            this.game.addMessage('{0} draws 2 cards thanks to {1}', player, this);
        }
        if(arg === 'gainGR') {
            player.modifyGhostRock(2);
            this.game.addMessage('{0} gains 2 GR thanks to {1}', player, this);
        }
        return true;
    }
}

export = FullMoonBrotherhood;
