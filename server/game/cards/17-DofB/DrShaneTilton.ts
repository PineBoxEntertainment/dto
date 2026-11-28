import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions');
class DrShaneTilton extends DudeCard {
    static code = '25020';
    setupCardAbilities() {
        this.action({
            title: 'Boot a dude',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude to boot',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude'],
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context);
                if (chosenTarget.hasKeyword('abomination')) {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: this,
                        effect: [
                            ability.effects.modifyBullets(2)
                        ]
                    }));
                    this.game.addMessage('{0} uses {1} to boot {2} and gains +2 bullets', context.player, this, chosenTarget);
                }
                else {
                    this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = DrShaneTilton;
