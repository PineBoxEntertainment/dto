import { requireEffectLocation, requireCard, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
class JohnAcesRadcliffeExp1 extends DudeCard {
    static code = '23026';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.hasAttachmentWithKeywords(['gadget', 'weapon']),
            match: this,
            effect: ability.effects.setAsStud()
        });
        this.persistentEffect({
            condition: () => true,
            match: card => this.equals(card.parent),
            effect: ability.effects.cannotBeTraded()
        });
        this.reaction({
            title: 'React: John "Aces" Radcliffe',
            when: {
                onCardEntersPlay: event => event.card === this
            },
            target: {
                activePromptTitle: 'Select a Gadget Weapon',
                choosingPlayer: 'current',
                cardCondition: {
                    location: ['hand', 'discard pile'],
                    controller: 'current',
                    condition: card => card.hasAllOfKeywords(['gadget', 'weapon'])
                },
                cardType: ['goods']
            },
            message: context => {
                const chosenTarget = requireCard(context.target);
                return this.game.addMessage('{0} uses {1} to equip him with a {2}', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onCardAbilityResolved: event => event.ability === resolvedAbility
                    },
                    match: chosenTarget,
                    effect: ability.effects.doesNotHaveToBeInvented()
                }), undefined, requireEffectLocation(chosenTarget.location));
                if(chosenTarget.location === 'hand') {
                    this.game.resolveGameAction(GameActions.putIntoPlay({
                        player: context.player,
                        card: chosenTarget,
                        params: {
                            playingType: 'ability',
                            targetParent: this,
                            context
                        }
                    }), context);
                } else {
                    this.game.resolveStandardAbility(StandardActions.putIntoPlay({
                        playType: 'ability',
                        abilitySourceType: 'ability',
                        targetParent: this
                    }), context.player, chosenTarget);
                }
            }
        });
    }
}
export = JohnAcesRadcliffeExp1;
