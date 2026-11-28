import { requireDude, requireShootout } from '../../types/cardScripts.js';
import type DudeCard = require('../../dudecard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class TurnTheOtherCheek extends SpellCard {
    static code = '25045';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Send dudes home',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose a dude to send home',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: 'sendHome'
            },
            difficulty: context => {
                const chosenTarget = requireDude(context.target);
                return Number(chosenTarget.getGrit(context));
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const dudesSentHome: DudeCard[] = [];
                const dudesUnbooted: DudeCard[] = [];
                requireShootout(this.game).sendHome(chosenTarget, context, { needToBoot: false }, () => dudesSentHome.push(chosenTarget));
                requireShootout(this.game).sendHome(requireDude(this.parent), context, { needToBoot: false }, () => dudesSentHome.push(requireDude(this.parent)));
                if (chosenTarget.booted) {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
                    dudesUnbooted.push(chosenTarget);
                }
                if (requireDude(this.parent).booted) {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: requireDude(this.parent) }), context);
                    dudesUnbooted.push(requireDude(this.parent));
                }
                this.game.queueSimpleStep(() => {
                    if (dudesSentHome.length) {
                        this.game.addMessage('{0} uses {1} to send {2} home', context.player, this, dudesSentHome);
                    }
                    if (dudesUnbooted.length) {
                        this.game.addMessage('{0} uses {1} to unboot {2}', context.player, this, dudesUnbooted);
                    }
                });
            },
        });
    }
}
export = TurnTheOtherCheek;
