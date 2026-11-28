import { requireDude, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import Factions = require('../../Constants/Factions.js');
import DudeCard = require('../../dudecard.js');
class DrGregoryTremane extends DudeCard {
    static code = '21030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            location: 'any',
            targetController: 'current',
            condition: () => this.controller.getFaction() === Factions.Entrepreneurs,
            effect: ability.effects.reduceSelfCost('any', () => this.controller.cardsInPlay.filter(card => card.isGadget()).length)
        });
        this.action({
            title: 'Shootout: Dr. Gregory Tremane',
            playType: ['shootout'],
            cost: ability.costs.boot(card => card.controller === this.controller &&
                card.isGadget() &&
                card.isParticipating()),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    condition: card => isDudeCard(card) && (!card.hasAttachment(att => att.isGadget()))
                },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} and boots {2} to send {3} home booted', context.player, this, context.costs.boot, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                requireShootout(this.game).sendHome(chosenTarget, context);
            }
        });
    }
}
export = DrGregoryTremane;
