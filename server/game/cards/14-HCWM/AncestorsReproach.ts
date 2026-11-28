import { requireDude } from '../../types/cardScripts.js';
import type { ScriptContext } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class AncestorsReproach extends SpellCard {
    static code = '22049';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Shootout: Ace card to summon Ancestor Spirit',
            playType: ['shootout'],
            cost: [
                ability.costs.bootSelf(),
                ability.costs.ace(card => card.location === 'hand' && card.controller === this.controller)
            ],
            difficulty: 8,
            onSuccess: (context) => {
                this.summonAncestorSpirit(context);
            },
        });
        this.spellAction({
            title: 'Cheatin\' Resolution: Summon Ancestor Spirit',
            playType: ['cheatin resolution'],
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            onSuccess: (context) => {
                this.summonAncestorSpirit(context);
            },
        });
    }
    summonAncestorSpirit(context: ScriptContext) {
        let ancestorspirit = context.player.placeToken('ancestor spirit', requireDude(this.parent).gamelocation);
        this.game.resolveGameAction(GameActions.joinPosse({ card: ancestorspirit }), context).thenExecute(() => {
            this.game.addMessage('{0} uses {1} and aces {2} to bring a {3} into their posse', context.player, this, context.costs.ace, ancestorspirit);
        });
    }
}
export = AncestorsReproach;
