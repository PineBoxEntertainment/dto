import type Player = require('../../player.js');
import { requireContext, type DudeScriptContext } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import SpellCard = require('../../spellcard.js');
class Forget extends SpellCard {
    static code = '02017';
    private context?: DudeScriptContext & {
        defaultAbility?: boolean;
    };
    private abilityTitle(ability: object): string | undefined {
        const title = Reflect.get(ability, 'title');
        return typeof title === 'string' ? title : undefined;
    }
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Forget',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude with ability',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    condition: card => isDudeCard(card) && (card.gamelocation === this.gamelocation || card.isAdjacent(this.gamelocation))
                },
                cardType: ['dude']
            },
            difficulty: 5,
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.context = Object.assign(context, { target: chosenTarget });
                const abilities = [...chosenTarget.abilities.actions, ...chosenTarget.abilities.reactions].filter(ability => ability.printed);
                if (abilities.length === 0) {
                    this.game.addMessage('{0} uses {1} on {2}, but they do not have any printed ability to forget', context.player, this, chosenTarget);
                    return;
                }
                if (abilities.length > 1) {
                    const buttons = abilities.map(ability => {
                        return { text: this.abilityTitle(ability), arg: this.abilityTitle(ability), method: 'blankAbility' };
                    });
                    this.game.promptWithMenu(context.player, this, {
                        activePrompt: {
                            menuTitle: 'Select ability to blank',
                            buttons: buttons
                        },
                        source: this
                    });
                }
                else {
                    requireContext(this.context).defaultAbility = true;
                    this.blankAbility(context.player, this.abilityTitle(abilities[0]));
                }
            },
        });
    }
    blankAbility(player: Player, arg: string | undefined) {
        const context = requireContext(this.context);
        this.untilEndOfRound(context.ability, ability => ({
            match: context.target,
            effect: ability.effects.cannotTriggerCardAbilities(ability => this.abilityTitle(ability) === arg)
        }));
        if (context.defaultAbility) {
            this.game.addMessage('{0} uses {1} on {2} to forget their ability', player, this, context.target);
        }
        else {
            this.game.addMessage('{0} uses {1} on {2} to forget "{3}" ability', player, this, context.target, arg);
        }
        return true;
    }
}
export = Forget;
