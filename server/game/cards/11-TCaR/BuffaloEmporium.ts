import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class BuffaloEmporium extends DeedCard {
    static code = '19023';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Buffalo Emporium',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.uuid)
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.cannotBeMovedViaCardEffects('opponent'),
                        ability.effects.cannotBeBooted('opponent', context => context.ability && context.ability.isCardAbility())
                    ]
                }));
                if (chosenTarget.hasKeyword('abomination')) {
                    if (chosenTarget.booted) {
                        this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
                        this.game.addMessage('{0} uses {1} to unboot {2}, prevent them from being booted or moved by opposing card effects ' +
                            ' and to give {0} +1 stud posse bonus while {2} is in the posse', context.player, this, chosenTarget);
                    }
                    else {
                        this.game.addMessage('{0} uses {1} to prevent {2} from being booted or moved by opposing card effects ' +
                            ' and to give {0} +1 stud posse bonus while {2} is in the posse', context.player, this, chosenTarget);
                    }
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        condition: () => chosenTarget.isParticipating() &&
                            chosenTarget.controller.equals(context.player),
                        match: context.player,
                        effect: ability.effects.modifyPosseStudBonus(1)
                    }));
                }
                else {
                    this.game.addMessage('{0} uses {1} to prevent {2} from being booted or moved by opposing card effects', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = BuffaloEmporium;
