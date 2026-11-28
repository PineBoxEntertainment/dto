import type AbilityDsl = require('../../abilitydsl.js');
import ActionCard = require('../../actioncard.js');
import GameActions = require('../../GameActions/index.js');
import DudeCard = require('../../dudecard.js');

class Ambush extends ActionCard {
    static code = '01114';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.job({
            title: 'Ambush',
            playType: 'noon',
            cost: ability.costs.bootLeader(),
            target: {
                activePromptTitle: 'Choose a dude to ambush',
                waitingPromptTitle: 'Waiting for opponent to choose a dude',
                cardCondition: { location: 'play area' },
                cardType: ['dude']
            },
            handler: (context) => {
                if(!(context.target instanceof DudeCard)) {
                    return;
                }
                if(!context.target.isWanted()) {
                    this.game.once('onLeaderPosseFormed', event =>
                        event.shootout.actOnLeaderPosse(dude => this.game.resolveGameAction(GameActions.addBounty({ card: dude }), context)));
                    this.game.addMessage('{0}\'s posse all receive 1 bounty since {1} is not wanted', context.player, context.target);
                }
            },
            message: context =>
                this.game.addMessage('{0} uses {1} to lead an ambush against {2}', context.player, this, context.target),
            onSuccess: (job, context) => {
                if(!context || !(job.mark instanceof DudeCard)) {
                    return;
                }
                if(job.mark.location === 'play area') {
                    this.game.resolveGameAction(GameActions.aceCard({ card: job.mark }), context).thenExecute(() => {
                        this.game.addMessage('{0} successfuly ambushed and aced {1}', context.player, job.mark);
                    });
                }
            }
        });
    }
}

export = Ambush;
