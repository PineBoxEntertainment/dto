import { requireDude, requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
import GameActions = require('../../GameActions/index.js');
class Intercession extends SpellCard {
    static code = '19038';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellReaction({
            when: {
                onDudeBecomesStud: event => event.card.controller !== this.controller
            },
            cost: ability.costs.bootSelf(),
            difficulty: 5,
            target: {
                activePromptTitle: 'Select your dude',
                waitingPromptTitle: 'Waiting for opponent to select a dude',
                cardCondition: card => isDudeCard(card) && (card.controller === this.controller && card.location === 'play area'),
                cardType: 'dude'
            },
            onSuccess: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setAsStud()
                }));
                this.game.addMessage('{0} uses {1} to make {2} a stud', context.player, this, chosenTarget);
            }
        });
        this.spellAction({
            title: 'Intercession',
            playType: 'shootout',
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            targets: {
                myDude: {
                    activePromptTitle: 'Select your dude',
                    waitingPromptTitle: 'Waiting for opponent to select a dude',
                    cardCondition: card => card.location === 'play area' && isDudeCard(card) && card.isParticipating() && card.controller === this.controller
                },
                theirDude: {
                    activePromptTitle: 'Select an opposing dude',
                    waitingPromptTitle: 'Waiting for opponent to select a dude',
                    cardCondition: card => card.location === 'play area' && isDudeCard(card) && card.isParticipating() && card.isOpposing(this.controller)
                }
            },
            onSuccess: (context) => {
                const resolvedAbility = requireAbility(context);
                if (requireDude(context.targets.getTarget('myDude')).booted) {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: requireDude(context.targets.getTarget('myDude')) })).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, requireDude(context.targets.getTarget('myDude')));
                    });
                }
                if (requireDude(context.targets.getTarget('theirDude')).booted) {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: requireDude(context.targets.getTarget('theirDude')) })).thenExecute(() => {
                        this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, requireDude(context.targets.getTarget('theirDude')));
                    });
                }
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: [
                        requireDude(context.targets.getTarget('myDude')),
                        requireDude(context.targets.getTarget('theirDude'))
                    ],
                    effect: ability.effects.modifyBullets(2)
                }));
                this.game.addMessage('{0} uses {1} to give {2} and {3} +2 Bullets', context.player, this, requireDude(context.targets.getTarget('myDude')), requireDude(context.targets.getTarget('theirDude')));
            },
        });
    }
}
export = Intercession;
