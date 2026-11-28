import type Player = require('../../player.js');
import type { DudeScriptContext } from '../../types/cardScripts.js';
import { requireContext, requireDude, requireAbility } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GameActions = require('../../GameActions/index.js');
class BBAttorneys extends DeedCard {
    static code = '01061';
    declare abilityContext?: DudeScriptContext;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'B & B Attorneys',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Select a wanted dude',
                cardCondition: { location: 'play area', wanted: true },
                cardType: ['dude']
            },
            handler: context => {
                this.abilityContext = Object.assign(context, { target: requireDude(context.target) });
                this.game.promptWithMenu(context.player, this, {
                    activePrompt: {
                        menuTitle: 'Raise or lower the bounty by one?',
                        buttons: [
                            {
                                text: 'Raise by one',
                                method: 'raise'
                            },
                            {
                                text: 'Lower by one',
                                method: 'lower'
                            }
                        ]
                    },
                    source: this
                });
            }
        });
    }
    raise(player: Player) {
        this.applyBountyEffect(player, 1);
        return true;
    }
    lower(player: Player) {
        this.applyBountyEffect(player, -1);
        return true;
    }
    applyBountyEffect(player: Player, amount: number) {
        const stored = requireContext(this.abilityContext);
        let text = 'raise';
        if (amount < 0) {
            text = 'lower';
            this.game.resolveGameAction(GameActions.removeBounty({ card: stored.target }), stored);
        }
        else {
            this.game.resolveGameAction(GameActions.addBounty({ card: stored.target }), stored);
        }
        this.game.addMessage('{0} uses {1} to {2} {3}\'s bounty by one', player, this, text, stored.target);
    }
}
export = BBAttorneys;
