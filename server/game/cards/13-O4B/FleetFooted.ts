import { requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions');
class FleetFooted extends ActionCard {
    static code = '21053';
    setupCardAbilities() {
        this.action({
            title: 'Noon: Send your dude home booted',
            playType: ['noon'],
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: { location: 'play area', controller: 'current' },
                cardType: ['dude'],
                gameAction: ['sendHome', 'boot']
            },
            message: context => {
                const chosenTarget = requireDude(context.target);
                return this.game.addMessage('{0} uses {1} to send {2} home booted', context.player, this, chosenTarget);
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                this.game.resolveGameAction(GameActions.sendHome({ card: chosenTarget }), context);
            }
        });
        this.action({
            title: 'Shootout: Give your dude +1 and opposing dude -1 bullets',
            playType: ['shootout'],
            targets: {
                yourDude: {
                    activePromptTitle: 'Choose your dude',
                    choosingPlayer: 'current',
                    cardCondition: { location: 'play area', controller: 'current', participating: true },
                    cardType: ['dude']
                },
                oppDude: {
                    activePromptTitle: 'Choose opposing dude',
                    choosingPlayer: 'current',
                    cardCondition: { location: 'play area', controller: 'opponent', participating: true },
                    cardType: ['dude']
                }
            },
            message: context => this.game.addMessage('{0} uses {1} to give {2} +1 bullets and {3} -1 bullets', context.player, this, requireDude(context.targets.getTarget('yourDude')), requireDude(context.targets.getTarget('oppDude'))),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(context.targets.getTarget('yourDude')),
                    effect: ability.effects.modifyBullets(1)
                }));
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireDude(context.targets.getTarget('oppDude')),
                    effect: ability.effects.modifyBullets(-1)
                }));
            }
        });
    }
}
export = FleetFooted;
