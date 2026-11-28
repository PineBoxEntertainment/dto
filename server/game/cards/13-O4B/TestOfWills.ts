import { findOpponent, requireCard, requireAbility, requireShootout } from '../../types/cardScripts.js';
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
class TestOfWills extends ActionCard {
    static code = '21056';
    setupCardAbilities() {
        this.action({
            title: 'Shootout: Test of Wills',
            playType: ['shootout'],
            target: {
                activePromptTitle: 'Choose a card to boot',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true,
                    booted: false
                },
                gameAction: 'boot'
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.game.resolveGameAction(GameActions.bootCard({ card: chosenTarget }), context).thenExecute(() => {
                    if (['goods', 'spell'].some(type => type === chosenTarget.getType())) {
                        this.applyAbilityEffect(resolvedAbility, ability => ({
                            match: chosenTarget,
                            effect: ability.effects.blankExcludingKeywords
                        }));
                        this.game.addMessage('{0} uses {1} to boot {2} and it loses all abilities, traits, and bonuses', context.player, this, chosenTarget);
                    }
                    else {
                        this.game.addMessage('{0} uses {1} to boot {2}', context.player, this, chosenTarget);
                    }
                });
            }
        });
        this.reaction({
            title: 'React: Test of Wills',
            when: {
                onPossesFormed: () => this.game.shootout &&
                    this.game.shootout.getPosseStat(this.owner, 'bullets') > this.game.shootout.getPosseStat(findOpponent(this.owner), 'bullets')
            },
            message: context => this.game.addMessage('{0} uses {1} to prevent shootout plays to bring dudes into either posse or send dudes home booted', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                requireShootout(this.game).actOnAllParticipants(dude => {
                    this.applyAbilityEffect(resolvedAbility, ability => ({
                        match: dude,
                        effect: ability.effects.cannotLeaveShootout('any', context => context.ability && context.ability.playTypePlayed() === 'shootout')
                    }));
                });
                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: requireShootout(this.game),
                    effect: [
                        ability.effects.cannotBringDudesIntoPosseByShootout()
                    ]
                }));
            }
        });
    }
}
export = TestOfWills;
