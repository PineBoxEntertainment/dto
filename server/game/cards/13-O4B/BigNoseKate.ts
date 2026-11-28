import { requireCard, requireDude, requireAbility } from '../../types/cardScripts.js';
import type DrawCard = require('../../drawcard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import JobAction = require('../../jobaction.js');
class BigNoseKate extends DudeCard {
    static code = '21031';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Big Nose Kate',
            playType: ['noon'],
            cost: ability.costs.discardFromHand(),
            target: {
                activePromptTitle: 'Select your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation)
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyBullets(1)
                }));
                let msg = '{0} uses {1} and discards {2} to give {3} +1 bullets';
                if (this.checkIfJobOrShootoutAction(requireCard(context.costs.discardFromHand))) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: chosenTarget,
                        effect: ability.effects.modifyInfluence(1)
                    }));
                    msg += ' and +1 influence';
                }
                if (!chosenTarget.isWanted()) {
                    this.game.promptForYesNo(context.player, {
                        title: 'Do you want to add a bounty to ' + chosenTarget.title + '?',
                        onYes: () => {
                            this.game.resolveGameAction(GameActions.addBounty({ card: chosenTarget }), context);
                            msg += ' and 1 bounty';
                        },
                        source: this
                    });
                }
                this.game.queueSimpleStep(() => {
                    this.game.addMessage(msg, context.player, this, context.costs.discardFromHand, chosenTarget);
                });
            }
        });
    }
    checkIfJobOrShootoutAction(card: DrawCard) {
        if (card.getType() !== 'action') {
            return false;
        }
        return card.abilities.actions.some(action => {
            if (action instanceof JobAction) {
                return true;
            }
            if (action.playType && (action.playType.includes('shootout') || action.playType.includes('shootout:join'))) {
                return true;
            }
            return false;
        });
    }
}
export = BigNoseKate;
