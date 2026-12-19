import { requireDude, requireAbility, requireShootout } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class ChargingBear extends DudeCard {
    static code = '19006';
    setupCardAbilities() {
        this.action({
            title: 'Charging Bear',
            playType: ['shootout'],
            condition: () => !this.booted,
            targets: {
                toAce: {
                    activePromptTitle: 'Select token dude to ace',
                    cardCondition: { location: 'play area', condition: card => isDudeCard(card) && (card.isToken()) },
                    cardType: ['dude'],
                    gameAction: 'ace'
                },
                toBootHome: {
                    activePromptTitle: 'Select an opposing dude to send home booted',
                    cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                    cardType: ['dude'],
                    gameAction: ['sendHome', 'boot']
                }
            },
            message: context => {
                this.game.addMessage('{0} uses {1} to ace {2}, send {3} home booted, and make {1} a stud', context.player, this, requireDude(context.targets.getTarget('toAce')), requireDude(context.targets.getTarget('toBootHome')));
            },
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.aceCard({ card: requireDude(context.targets.getTarget('toAce')) }), context);
                requireShootout(this.game).sendHome(requireDude(context.targets.getTarget('toBootHome')), context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: this,
                    effect: ability.effects.setAsStud()
                }));
            }
        });
    }
}
export = ChargingBear;
