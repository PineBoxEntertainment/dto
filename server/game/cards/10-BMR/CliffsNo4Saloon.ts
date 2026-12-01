import {isDudeCard} from '../../types/physicalCards.js';
import {requireDude, requireAbility} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');

class CliffsNo4Saloon extends DeedCard {
    static code = '18025';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Cliff\'s #4 Saloon',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card =>
                        isDudeCard(card) && (card.gamelocation === this.gamelocation ||
                        card.isAdjacent(this.gamelocation) &&
                        card.isInControlledLocation())
                },
                cardType: ['dude'],
                gameAction: ['setAsStud']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);

                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.setAsStud()
                    ]
                }));
                this.game.addMessage('{0} uses {1} to make {2} a stud', context.player, this, chosenTarget);
            }
        });
    }
}

export = CliffsNo4Saloon;
