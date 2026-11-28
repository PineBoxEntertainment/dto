import { requireContext, requireAbility, requireDude } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type { ScriptContext, DudeScriptContext } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class LauraBanks extends DudeCard {
    static code = '24065';
    declare private abilityContext?: DudeScriptContext;
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Laura Banks',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'any', participating: true },
                cardType: ['dude'],
                gameAction: { or: ['addBounty', 'removeBounty'] }
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: `Increase or Decrease bounty on ${chosenTarget.title}?`,
                        buttons: [
                            {
                                text: 'Increase by 1',
                                method: 'changeBountyLaura',
                                arg: 'increase',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('addBounty', this.abilityContext)
                            },
                            {
                                text: 'Decrease by 1',
                                method: 'changeBountyLaura',
                                arg: 'decrease',
                                disabled: !requireContext(this.abilityContext).target.allowGameAction('removeBounty', this.abilityContext) &&
                                    chosenTarget.bounty > 0
                            }
                        ]
                    },
                    source: this
                });
            }
        });
    }
    changeBountyLaura(player: Player, arg: string) {
        if (arg === 'increase') {
            this.game.resolveGameAction(GameActions.addBounty({ card: requireContext(this.abilityContext).target }), requireContext(this.abilityContext));
        }
        else {
            this.game.resolveGameAction(GameActions.removeBounty({ card: requireContext(this.abilityContext).target }), requireContext(this.abilityContext));
        }
        this.game.addMessage('{0} uses {1} to {2} {3}\'s bounty by 1', player, this, arg, requireContext(this.abilityContext).target);
        return true;
    }
}
export = LauraBanks;
