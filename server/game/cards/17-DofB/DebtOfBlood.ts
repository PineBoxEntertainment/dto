import { requireDude, requireAbility } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
import GenericTracker = require('../../EventTrackers/GenericTracker.js');
class DebtOfBlood extends ActionCard {
    static code = '25054';
    declare private trackerAce: GenericTracker<CardScriptEvent<'onCardAced'>>;
    declare private trackerDiscard: GenericTracker<CardScriptEvent<'onCardDiscarded'>>;
    setupCardAbilities() {
        this.trackerAce = GenericTracker.forRound<CardScriptEvent<'onCardAced'>>(this.game, 'onCardAced', event => {
            const isOpposingCardEffect = 'context' in event && event.context && typeof event.context === 'object' && 'player' in event.context && event.context.player === event.card.controller.getOpponent() && event.isCardEffect;
            return isDudeCard(event.card) && event.card.controller === this.controller && (event.isCasualty || isOpposingCardEffect);
        });
        this.trackerDiscard = GenericTracker.forRound<CardScriptEvent<'onCardDiscarded'>>(this.game, 'onCardDiscarded', event => {
            const isOpposingCardEffect = 'context' in event && event.context && typeof event.context === 'object' && 'player' in event.context && event.context.player === event.card.controller.getOpponent() && event.isCardEffect;
            return isDudeCard(event.card) && event.card.controller === this.controller && (event.isCasualty || isOpposingCardEffect);
        });
        this.action({
            title: 'Shootout: Debt of Blood',
            playType: ['shootout'],
            ifCondition: () => this.trackerAce.eventHappened() || this.trackerDiscard.eventHappened(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it fails because none of their dudes was aced or discarded this turn', context.player, this),
            target: {
                activePromptTitle: 'Select your dude',
                cardCondition: { location: 'play area', controller: 'current', participating: true },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to give {2} +3 bullets and make them a stud', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(3),
                        ability.effects.setAsStud()
                    ]
                }));
            }
        });
        this.action({
            title: 'Noon: Debt of Blood',
            playType: ['noon'],
            ifCondition: () => this.trackerAce.eventHappened(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it fails because none of their dudes was aced this turn', context.player, this),
            target: {
                activePromptTitle: 'Select your dude',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to give {2} +3 bullets and make them a stud', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: [
                        ability.effects.modifyBullets(3),
                        ability.effects.setAsStud()
                    ]
                }));
            }
        });
    }
}
export = DebtOfBlood;
