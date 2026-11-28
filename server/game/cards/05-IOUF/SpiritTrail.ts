import { requireBoardCard } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import { requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class SpiritTrail extends SpellCard {
    static code = '09033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.whileAttached({
            targetController: 'any',
            condition: () => true,
            effect: [
                ability.effects.additionalDynamicAdjacency(card => {
                    if (!card.isLocationCard()) {
                        return false;
                    }
                    return this.game.findCardsInLocation(card.uuid, cardInLocation => ['09033', '24207'].some(code => code === cardInLocation.code) && !cardInLocation.isNotPlanted()).length;
                }, this.uuid)
            ]
        });
        this.spellAction({
            title: 'Spirit Trail',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: context => {
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select a dude',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.location === 'play area' &&
                        card.controller === context.player &&
                        card.gamelocation === this.gamelocation),
                    cardType: 'dude',
                    gameAction: 'moveDude',
                    onSelect: (player, dude) => {
                        const selectedDude = requireDude(dude);
                        this.game.promptForLocation(player, {
                            activePromptTitle: 'Choose destination for ' + selectedDude.title,
                            waitingPromptTitle: 'Waiting for opponent to choose destination',
                            cardCondition: { location: 'play area' },
                            onSelect: (player, location) => {
                                this.game.resolveGameAction(GameActions.moveDude({
                                    card: selectedDude,
                                    targetUuid: requireBoardCard(location).uuid
                                }), context);
                                this.game.addMessage('{0} uses {1} to move {2} to {3}', player, this, selectedDude, location);
                                return true;
                            }
                        });
                        return true;
                    }
                });
            },
        });
    }
}
export = SpiritTrail;
