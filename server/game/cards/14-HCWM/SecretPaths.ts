import { requireBoardCard } from '../../types/cardScripts.js';
import type DudeCard = require('../../dudecard.js');
import type AbilityDsl = require('../../abilitydsl.js');
import GameActions = require('../../GameActions/index.js');
import SpellCard = require('../../spellcard.js');
class SecretPaths extends SpellCard {
    static code = '22050';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.spellAction({
            title: 'Noon: Secret Paths',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: { cardType: 'location' },
            difficulty: 8,
            onSuccess: (context) => {
                const chosenTarget = requireBoardCard(context.target);
                const dudesToMove = this.game.getDudesAtLocation(this.gamelocation, dude => dude.controller === context.player && !dude.booted);
                const movedDudes: DudeCard[] = [];
                const action = GameActions.simultaneously(dudesToMove.map(card => GameActions.moveDude({
                    card,
                    targetUuid: chosenTarget.uuid,
                    options: { allowBooted: false }
                }).thenExecute(() => movedDudes.push(card))));
                this.game.resolveGameAction(action, context).thenExecute(() => {
                    this.game.addMessage('{0} uses {1} to move {2} to {3}', context.player, this, movedDudes, chosenTarget);
                });
            }
        });
    }
}
export = SecretPaths;
