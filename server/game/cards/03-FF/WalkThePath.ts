import { requireDude } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class WalkThePath extends SpellCard {
    static code = '05033';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Walk the Path',
            playType: 'noon',
            cost: ability.costs.bootSelf(),
            difficulty: 6,
            target: {
                activePromptTitle: 'Select your dude to move',
                cardCondition: { location: 'play area' },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                const attachedDude = requireDude(this.parent);
                this.game.resolveGameAction(GameActions.moveDude({
                    card: chosenTarget,
                    targetUuid: attachedDude.gamelocation
                }), context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, chosenTarget, attachedDude.locationCard);
                });
            },
        });
        this.spellAction({
            title: 'Shootout: Walk the Path',
            playType: 'shootout:join',
            cost: ability.costs.bootSelf(),
            difficulty: 7,
            target: {
                activePromptTitle: 'Select your dude to join',
                cardCondition: { location: 'play area', participating: false },
                cardType: ['dude'],
                gameAction: 'joinPosse'
            },
            onSuccess: (context) => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.joinPosse({ card: chosenTarget }), context).thenExecute(event => {
                    if (event.card.booted) {
                        this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context).thenExecute(event => {
                            if (event.card.booted) {
                                this.game.addMessage('{0} uses {1} to join {2} to posse', context.player, this, chosenTarget);
                            }
                            else {
                                this.game.addMessage('{0} uses {1} to join {2} to posse and unboots them', context.player, this, chosenTarget);
                            }
                        });
                    }
                    else {
                        this.game.addMessage('{0} uses {1} to join {2} to posse.', context.player, this, chosenTarget);
                    }
                });
            },
        });
    }
}
export = WalkThePath;
