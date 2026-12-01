import { findOpponent, requireShootout, requireAbility, requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import { isDudeCard } from '../../types/physicalCards.js';
import ActionCard = require('../../actioncard.js');
class FriendsInHighPlaces extends ActionCard {
    static code = '19043';
    setupCardAbilities() {
        this.reaction<CardScriptEvent<'onDudeCalledOut'>>({
            title: 'React: Friends in High Places',
            when: {
                onDudeCalledOut: event => event.callee.controller === this.controller &&
                    Number(event.callee.influence) > Number(event.caller.influence) &&
                    !event.callee.booted &&
                    event.canReject === true
            },
            message: context => {
                this.game.addMessage('{0} uses {1} to refuse the callout without moving home booted', context.player, this);
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onCardCallOutFinished: () => true
                    },
                    match: context.event.callee,
                    effect: ability.effects.canRefuseWithoutGoingHomeBooted()
                }));
            }
        });
        this.action({
            title: 'Shootout: Friends in High Places',
            playType: 'shootout',
            ifCondition: () => requireShootout(this.game).getPosseStat(this.controller, 'influence') > requireShootout(this.game).getPosseStat(findOpponent(this.controller), 'influence'),
            ifFailMessage: context => {
                this.game.addMessage('{0} uses {1} but does not make anyone a stud because their posse\'s total influence is less than the opposing posse\'s', context.player, this);
            },
            target: {
                activePromptTitle: 'Select a dude to make a stud',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    participating: true,
                    condition: card => isDudeCard(card) && (card.isDraw())
                },
                cardType: ['dude'],
                ifAble: true
            },
            handler: context => {
                const chosenTarget = context.target == null ? context.target : requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget ?? undefined,
                    effect: ability.effects.setAsStud()
                }));
                this.game.addMessage('{0} uses {1} to make {2} a stud', context.player, this, chosenTarget);
            }
        });
    }
}
export = FriendsInHighPlaces;
