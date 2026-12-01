import { requireAbility, requireDude } from '../../types/cardScripts.js';
import GameActions = require('../../GameActions/index.js');
import StandardActions = require('../../PlayActions/StandardActions.js');
import ActionCard = require('../../actioncard.js');
class UnexpectedAllies extends ActionCard {
    static code = '26056';
    setupCardAbilities() {
        this.action({ title: 'Cheatin\' Resolution: Unexpected Allies', playType: 'cheatin resolution',
            target: { activePromptTitle: 'Choose a dude from your discard pile', cardType: 'dude', cardCondition: { location: 'discard pile', controller: 'current' } },
            handler: context => {
                const dude = requireDude(context.target);
                this.game.resolveGameAction(GameActions.addToHand({ card: dude }), context).thenExecute(() => {
                    if(!this.game.shootout) {
                        return;
                    }
                    const shootout = this.game.shootout;
                    this.game.promptForYesNo(context.player, { title: 'Pay all costs to have this dude join your posse?',
                        onYes: player => this.game.resolveStandardAbility(StandardActions.putIntoPlay({ playType: 'ability', abilitySourceType: 'card', targetLocationUuid: shootout.gamelocation }, () => {
                            this.game.resolveGameAction(GameActions.joinPosse({ card: dude }), context).thenExecute(event => {
                                if(!event.isNull() && dude.isParticipating()) {
                                    this.untilEndOfShootoutRound(requireAbility(context), ability => ({ match: player, effect: ability.effects.modifyHandRankMod(2) }));
                                }
                            });
                        }), player, dude), source: this
                    });
                });
            }
        });
    }
}
export = UnexpectedAllies;
