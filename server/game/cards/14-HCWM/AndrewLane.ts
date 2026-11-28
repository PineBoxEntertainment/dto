import { requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import LegendCard = require('../../legendcard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class AndrewLane extends LegendCard {
    static code = '22001';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout &&
                this.controller.equals(this.game.shootout.leaderPlayer),
            match: card => card.controller.equals(this.owner) &&
                isDudeCard(card) &&
                card.isParticipating() &&
                !card.hasAttachmentWithKeywords(['weapon']),
            effect: ability.effects.modifyBullets(-1)
        });
        this.action({
            title: 'Shootout: Andrew Lane',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select weapon',
                cardCondition: {
                    location: 'hand',
                    controller: 'current',
                    condition: card => card.hasKeyword('weapon') &&
                        !card.isUnique()
                }
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                resolvedAbility.selectAnotherTarget(context.player, context, {
                    activePromptTitle: 'Select your dude to receive weapon',
                    waitingPromptTitle: 'Waiting for opponent to select dude',
                    cardCondition: card => isDudeCard(card) && (card.isParticipating() &&
                        card.controller === context.player &&
                        !card.isToken()),
                    cardType: 'dude',
                    onSelect: (player, dude) => {
                        const selectedDude = requireDude(dude);
                        this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                            playType: 'ability',
                            abilitySourceType: 'card',
                            targetParent: selectedDude
                        }, () => {
                            this.game.addMessage('{0} uses {1} to attach {2} to {3}', player, this, chosenTarget, selectedDude);
                        }), player, chosenTarget);
                        return true;
                    },
                    source: this
                });
            }
        });
    }
}
export = AndrewLane;
