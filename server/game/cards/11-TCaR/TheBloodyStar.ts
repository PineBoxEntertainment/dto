import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');
import GoodsCard = require('../../goodscard.js');
class TheBloodyStar extends GoodsCard {
    static code = '19030';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.attachmentRestriction({ not: { keyword: 'deputy' } });
        this.whileAttached({
            effect: [
                ability.effects.cannotRefuseCallout(this, dude => dude instanceof DudeCard && !dude.isWanted()),
                ability.effects.canBeCalledOutAtHome()
            ]
        });
        this.traitReaction({
            when: {
                onCardEntersPlay: event => this.equals(event.card)
            },
            handler: context => {
                this.game.resolveGameAction(GameActions.addBounty({ card: requireDude(this.parent), amount: 2 }), context).thenExecute(() => {
                    this.game.addMessage('{0} adds 2 bounty to {1} due to {2} entering play', context.player, this.parent, this);
                });
            }
        });
    }
}
export = TheBloodyStar;
