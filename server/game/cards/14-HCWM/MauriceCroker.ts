import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
class MauriceCroker extends DudeCard {
    static code = '22013';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Maurice Croker',
            playType: ['shootout'],
            ifCondition: () => {
                if (!this.game.shootout) {
                    return false;
                }
                const myPosse = this.game.shootout.getPosseByPlayer(this.controller);
                return myPosse?.getDudes(dude => dude.isStud()).length === 0;
            },
            ifFailMessage: context => this.game.addMessage('{0} uses {1}, but it does not have any effect because there is stud in {1}\'s posse', context.player, this),
            target: {
                activePromptTitle: 'Choose a dude',
                choosingPlayer: 'current',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: 'setAsDraw'
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to make {2} a draw', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setAsDraw()
                }));
            }
        });
    }
}
export = MauriceCroker;
