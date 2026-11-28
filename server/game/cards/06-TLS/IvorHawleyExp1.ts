import { requireCards } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class IvorHawleyExp1 extends DudeCard {
    static code = '10011';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.controller.getFaction() === Factions.Fearmongers,
            effect: ability.effects.reduceSelfCost('any', () => this.getNumOfAboms())
        });
        this.reaction({
            title: 'React: Ivor Hawley',
            when: {
                onCardEntersPlay: event => event.card === this &&
                    event.originalLocation === 'hand'
            },
            target: {
                activePromptTitle: 'Choose up to 2 cards',
                cardCondition: {
                    location: 'dead pile',
                    controller: 'current',
                    condition: card => card.hasKeyword('hex') || card.hasKeyword('abomination')
                },
                cardType: ['dude', 'spell'],
                numCards: 2,
                multiSelect: true
            },
            message: context => {
                const chosenTarget = requireCards(context.target);
                return this.game.addMessage('{0} uses {1} to put {2} into play reducing their cost by 3 each', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCards(context.target);
                chosenTarget.forEach(target => this.game.resolveStandardAbility(StandardActions.putIntoPlayWithReduction(3), context.player, target));
            }
        });
    }
    getNumOfAboms() {
        return this.game.allCards.reduce((num, card) => {
            if (['play area', 'dead pile'].some(location => location === card.location) && card.hasKeyword('abomination')) {
                return num + 1;
            }
            return num;
        }, 0);
    }
}
export = IvorHawleyExp1;
