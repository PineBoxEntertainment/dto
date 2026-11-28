import { requireContext, requireCard } from '../../types/cardScripts.js';
import DrawCard = require('../../drawcard.js');
import type Player = require('../../player.js');
import type { ScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions');
class HellstrommePlant9 extends DeedCard {
    static code = '19026';
    private context?: ScriptContext & {
        target: DrawCard;
        defaultAbility?: boolean;
    };
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Noon/Shootout: Hellstromme Plant #9',
            playType: ['noon', 'shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.payGhostRock(1)
            ],
            target: {
                activePromptTitle: 'Choose a Horse or Gadget',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => card instanceof DrawCard && card.parent &&
                        card.parent.owner === this.controller &&
                        (!this.game.shootout || card.isParticipating()) &&
                        (card.hasKeyword('gadget') || card.hasKeyword('horse'))
                }
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
                this.context = Object.assign(context, { target: chosenTarget });
                const abilities = [...chosenTarget.abilities.actions, ...chosenTarget.abilities.reactions];
                if (abilities.length === 0) {
                    this.game.addMessage('{0} uses {1} on {2}, but it does not have any ability to refresh', context.player, this, chosenTarget);
                    return;
                }
                if (abilities.length > 1) {
                    const buttons = abilities.map(ability => {
                        const title = 'title' in ability && typeof ability.title === 'string' ? ability.title : undefined;
                        return { text: title, arg: title, method: 'refreshAbility' };
                    });
                    this.game.promptWithMenu(context.player, this, {
                        activePrompt: {
                            menuTitle: `Select ${chosenTarget.title}'s ability to refresh`,
                            buttons: buttons
                        },
                        source: this
                    });
                }
                else {
                    requireContext(this.context).defaultAbility = true;
                    this.refreshAbility(context.player, 'title' in abilities[0] && typeof abilities[0].title === 'string' ? abilities[0].title : undefined);
                }
            }
        });
    }
    refreshAbility(player: Player, arg: string | undefined) {
        const selectedAbility = [...requireContext(this.context).target.abilities.actions, ...requireContext(this.context).target.abilities.reactions]
            .find(ability => 'title' in ability && ability.title === arg);
        if (selectedAbility) {
            selectedAbility.resetAbilityUsage();
        }
        if (requireContext(this.context).defaultAbility) {
            this.game.addMessage('{0} uses {1} on {2} to refresh its ability', player, this, requireContext(this.context).target);
        }
        else {
            this.game.addMessage('{0} uses {1} on {2} to refresh "{3}" ability', player, this, requireContext(this.context).target, arg);
        }
        return true;
    }
}
export = HellstrommePlant9;
