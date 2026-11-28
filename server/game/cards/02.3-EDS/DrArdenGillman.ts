import { requireDude, requirePull, requireShootout } from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import GameActions = require('../../GameActions/index.js');
class DrArdenGillman extends DudeCard {
    static code = '04005';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.action({
            title: 'Shootout: Dr. Arden Gillman',
            playType: ['shootout'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose an opposing dude',
                choosingPlayer: 'current',
                cardCondition: {
                    location: 'play area',
                    controller: 'opponent',
                    participating: true
                },
                cardType: ['dude']
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const shootout = requireShootout(this.game);
                context.player.pullForSkill(chosenTarget.getGrit(context), 'mad scientist', {
                    successHandler: context => {
                        const resolvedPull = requirePull(context);
                        let targetAced = false;
                        if (Number(context.totalPullValue) - 6 >= Number(chosenTarget.getGrit(context))) {
                            targetAced = true;
                            this.game.resolveGameAction(GameActions.aceCard({ card: chosenTarget }), context)
                                .thenExecute(() => this.game.addMessage('{0} uses {1} to ace {2}', context.player, this, chosenTarget));
                        }
                        else {
                            shootout.sendHome(chosenTarget, context)
                                .thenExecute(() => this.game.addMessage('{0} uses {1} to send {2} home', context.player, this, chosenTarget));
                        }
                        if (resolvedPull.pulledCard.getType() === 'joker' || resolvedPull.pulledSuit === 'Spades') {
                            if (targetAced) {
                                this.game.resolveGameAction(GameActions.aceCard({ card: this }), context)
                                    .thenExecute(() => this.game.addMessage('{0} uses {1} to ace himself because the pull was a Joker or Spades', context.player, this));
                            }
                            else {
                                shootout.sendHome(this, context)
                                    .thenExecute(() => this.game.addMessage('{0} uses {1} to send him home because the pull was a Joker or Spades', context.player, this));
                            }
                        }
                    },
                    pullingDude: this,
                    source: this
                }, context);
            }
        });
    }
}
export = DrArdenGillman;
