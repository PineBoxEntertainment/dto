import { requireCard, requireContext, requireAbility } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import type { ScriptContext } from '../../types/cardScripts.js';
import TechniqueCard = require('../../techniquecard.js');
class MantisPinch extends TechniqueCard {
    static code = '23049';
    declare private context?: ScriptContext & {
        target: DrawCard;
        defaultAbility?: boolean;
    };
    setupCardAbilities() {
        this.techniqueAction({
            title: 'Noon: Mantis Pinch',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose a card with ability',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    condition: (card, context) => !context.kfDude ||
                        card.gamelocation === context.kfDude.gamelocation
                }
            },
            onSuccess: (context) => {
                this.mantisBlank(context);
            },
        });
        this.techniqueAction({
            title: 'Shootout: Mantis Pinch',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a card with ability',
                cardCondition: {
                    location: 'play area',
                    controller: 'any',
                    participating: true
                }
            },
            onSuccess: (context) => {
                this.mantisBlank(context);
            },
        });
    }
    mantisBlank(context: ScriptContext) {
        const target = requireCard(context.target);
        this.context = Object.assign(context, { target });
        const abilities = [...target.abilities.actions, ...target.abilities.reactions].filter(ability => ability.printed);
        if (abilities.length === 0) {
            this.game.addMessage('{0} uses {1} on {2}, but it/they do not have any printed ability', context.player, this, context.target);
            return;
        }
        if (abilities.length > 1) {
            const buttons = abilities.map(ability => {
                const title = 'title' in ability && typeof ability.title === 'string' ? ability.title : undefined;
                return { text: title, arg: title, method: 'blankAbility' };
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
            this.blankAbility(context.player, 'title' in abilities[0] && typeof abilities[0].title === 'string' ? abilities[0].title : undefined);
        }
    }
    blankAbility(player: Player, arg: string | undefined) {
        this.untilEndOfRound(requireAbility(requireContext(this.context)), ability => ({
            match: requireContext(this.context).target,
            effect: ability.effects.cannotTriggerCardAbilities(ability => 'title' in ability && ability.title === arg)
        }));
        if (requireContext(this.context).defaultAbility) {
            this.game.addMessage('{0} uses {1} on {2} to make their/its ability unusable', player, this, requireContext(this.context).target);
        }
        else {
            this.game.addMessage('{0} uses {1} on {2} to make "{3}" ability unusable', player, this, requireContext(this.context).target, arg);
        }
        return true;
    }
}
export = MantisPinch;
