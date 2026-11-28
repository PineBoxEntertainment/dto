import { requireDude, requireAbility } from '../../types/cardScripts.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class BlackOwl extends DudeCard {
    static code = '19008';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Black Owl',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a dude',
                cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.modifyValue(5)
                }));
                if (!this.booted) {
                    this.game.promptForYesNo(context.player, {
                        title: 'Do you want to boot to select first casualty?',
                        onYes: player => {
                            this.game.resolveGameAction(GameActions.bootCard({ card: this }), context).thenExecute(() => {
                                this.untilEndOfShootoutRound(resolvedAbility, ability => ({
                                    match: chosenTarget,
                                    effect: ability.effects.selectAsFirstCasualty()
                                }));
                            });
                            this.game.addMessage('{0} uses {1} and boots him to give {2} +5 value and they have to be selected as first casualty', player, this, chosenTarget);
                        },
                        onNo: player => {
                            this.game.addMessage('{0} uses {1} to give {2} +5 value', player, this, chosenTarget);
                        },
                        source: this
                    });
                }
                else {
                    this.game.addMessage('{0} uses {1} to give {2} +5 value', context.player, this, chosenTarget);
                }
            }
        });
    }
}
export = BlackOwl;
