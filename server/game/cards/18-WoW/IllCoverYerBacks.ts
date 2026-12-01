import { requireDude, requireDudes } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import GameActions = require('../../GameActions/index.js');
import ActionCard = require('../../actioncard.js');
import type DudeCard = require('../../dudecard.js');

class IllCoverYerBacks extends ActionCard {
    static code = '26055';

    setupCardAbilities() {
        this.action({
            title: 'Resolution: I\'ll Cover Yer Backs!',
            playType: 'resolution',
            target: {
                activePromptTitle: 'Choose your dude to boot',
                cardType: 'dude',
                gameAction: 'boot',
                cardCondition: {location: 'play area', controller: 'current', participating: true, booted: false}
            },
            handler: context => {
                const cover = requireDude(context.target);
                this.game.resolveGameAction(GameActions.bootCard({card: cover}), context).thenExecute(() => {
                    this.game.promptForSelect(context.player, {
                        activePromptTitle: 'Choose up to two of your dudes to send home',
                        cardType: 'dude',
                        multiSelect: true,
                        numCards: 2,
                        gameAction: 'sendHome',
                        cardCondition: {location: 'play area', controller: 'current', participating: true},
                        onSelect: (player, cards) => {
                            const sent: DudeCard[] = [];
                            const moves = requireDudes(cards).map(card => GameActions.sendHome({
                                card, options: {needToBoot: true}
                            }).thenExecute(() => {
                                if(card.isAtHome() && !card.isParticipating()) {
                                    sent.push(card);
                                }
                            }));
                            this.game.resolveGameAction(GameActions.simultaneously(moves), context).thenExecute(() => {
                                this.game.addMessage('{0} uses {1}, booting {2} to send {3} home.', player, this, cover, sent);
                                const coverGrit = Number(cover.getGrit(context));
                                const eligible = sent.filter(card => Number(card.getGrit(context)) < coverGrit);
                                if(!eligible.length) {
                                    return;
                                }
                                this.game.promptForSelect(player, {
                                    activePromptTitle: 'You may unboot one of the sent-home dudes',
                                    cardType: 'dude',
                                    gameAction: 'unboot',
                                    cardCondition: card => isDudeCard(card) && eligible.includes(card),
                                    onSelect: (_player, card) => {
                                        this.game.resolveGameAction(GameActions.unbootCard({card: requireDude(card)}), context);
                                        return true;
                                    },
                                    source: this
                                });
                            });
                            return true;
                        },
                        source: this
                    });
                });
            }
        });
    }
}
export = IllCoverYerBacks;
