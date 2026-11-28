import { requireContext, requireAbility, requireCard, requireDude } from '../../types/cardScripts.js';
import type { CardScriptEvent } from '../../types/gameEvents.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext, ScriptReactionContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import {BountyType} from '../../Constants/index.js';
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class DispatchOffice extends DeedCard {
    static code = '25033';
    declare private abilityContext?: ScriptReactionContext<import('../../types/gameEvents.js').CardScriptEvent<'onCardBountyAdded'>>;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.reaction<CardScriptEvent<'onCardBountyAdded'>>({
            title: 'React: Modify bounty',
            when: {
                onCardBountyAdded: event => event.reason === BountyType.breaking
            },
            cost: [ability.costs.bootSelf()],
            handler: context => {
                if (requireDude(context.event.card).bounty === 0) {
                    this.game.resolveGameAction(GameActions.addBounty({ card: requireDude(context.event.card) }), context);
                }
                else {
                    this.abilityContext = context;
                    this.game.promptWithMenu(context.player, this, {
                        activePrompt: {
                            menuTitle: 'Raise or lower bounty (by 1)?',
                            buttons: [
                                {
                                    text: 'Raise by 1',
                                    method: 'raise',
                                    disabled: !requireDude(requireContext(this.abilityContext).event.card).allowGameAction('increaseBounty', context)
                                },
                                {
                                    text: 'Lower by 1',
                                    method: 'lower',
                                    disabled: !requireDude(requireContext(this.abilityContext).event.card).allowGameAction('decreaseBounty', context)
                                }
                            ]
                        },
                        source: this
                    });
                }
            }
        });
    }
    raise(player: Player) {
        this.modifyBountyAbility(player, 1);
        return true;
    }
    lower(player: Player) {
        this.modifyBountyAbility(player, -1);
        return true;
    }
    modifyBountyAbility(player: Player, amount: number) {
        if (amount < 0) {
            this.game.resolveGameAction(GameActions.removeBounty({
                card: requireDude(requireContext(this.abilityContext).event.card)
            }), requireContext(this.abilityContext))
                .thenExecute(() => this.game.addMessage('{0} uses {1} to decrease {2}\'s bounty by 1', player, this, requireContext(this.abilityContext).event.card));
        }
        else {
            this.game.resolveGameAction(GameActions.addBounty({
                card: requireDude(requireContext(this.abilityContext).event.card)
            }), requireContext(this.abilityContext))
                .thenExecute(() => this.game.addMessage('{0} uses {1} to increase {2}\'s bounty by 1', player, this, requireContext(this.abilityContext).event.card));
        }
    }
}
export = DispatchOffice;
