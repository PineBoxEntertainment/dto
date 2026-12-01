import type { LeavingProperties, LeavingCard, LeavingPlayer } from '../types/movementActions.js';
import type { ActionContext } from '../types/gameActions.js';
import type { EventPayloads } from '../types/events.js';
import type DudeCard = require('../dudecard.js');
function isBountyDude(card: LeavingCard): card is DudeCard {
    return card.getType() === 'dude' && 'bounty' in card && typeof card.bounty === 'number' && 'collectBounty' in card && typeof card.collectBounty === 'function';
}
import GameAction = require('./GameAction.js');

class AceCard extends GameAction<LeavingProperties> {
    constructor() {
        super('ace');
    }

    canChangeGameState({ card }: LeavingProperties) {
        return ['draw deck', 'hand', 'play area', 'draw hand', 'discard pile', 'being played'].some(location => location === card.location);
    }

    createEvent({ card, canPrevent = true, options = { isCardEffect: true }, context }: LeavingProperties) {
        const params: EventPayloads<LeavingCard, LeavingPlayer, ActionContext>['onCardAced'] = {
            card: card,
            canPrevent: canPrevent,
            originalLocation: card.location,
            isCardEffect: options.isCardEffect,
            isCasualty: options.isCasualty,
            fromPosse: card.isParticipating(),
            context: context
        };
        if(context) {
            params.isFromOpponent = context.player !== card.controller;
        }
        return this.event('onCardAced', params, event => {
            if(event.originalLocation === 'play area' && isBountyDude(event.card) && event.card.bounty) {
                if((event.isCardEffect && event.isFromOpponent) || event.isCasualty) {
                    if(!event.card.collectBounty) {
                        throw new TypeError('A bounty-bearing card requires a bounty collector');
                    }
                    event.card.collectBounty(event.card.controller.getOpponent());
                }
            }
            event.cardStateWhenAced = event.card.createSnapshot();
            event.card.controller.moveCard(event.card, 'dead pile');
        });
    }
}

export = new AceCard();
