import type { GameEvent } from '../../types/gameEvents.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DeedCard = require('../../deedcard.js');
import GenericTracker = require('../../EventTrackers/GenericTracker.js');
class FlintsAmusements extends DeedCard {
    static code = '08010';
    declare trackers: Record<string, GenericTracker<GameEvent<'onCardAbilityResolved'>>>;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.trackers = {};
        this.game.getPlayers().forEach(player => this.trackers[player.name] = GenericTracker.forRound<GameEvent<'onCardAbilityResolved'>>(this.game, 'onCardAbilityResolved', event => event.context.player === player && event.ability.playTypePlayed() === 'cheatin resolution'));
        this.traitReaction({
            when: {
                onCardPlayed: event => event.ability.playTypePlayed() === 'resolution' || event.ability.playTypePlayed() === 'cheatin resolution'
            },
            message: context => this.game.addMessage('{0} gains 1 GR thanks to the {1}', context.player, this),
            handler: () => {
                this.controller.modifyGhostRock(1);
            }
        });
        this.action({
            title: 'Flint\'s Amusements',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            ifCondition: () => this.trackers[this.controller.name].eventHappened(),
            ifFailMessage: context => this.game.addMessage('{0} uses {1} but does not draw a card because they did not play Cheatin\' Resolution this day.', context.player, this),
            message: context => this.game.addMessage('{0} uses {1} to draw a card because they played Cheatin\' Resolution this day.', context.player, this),
            handler: context => {
                context.player.drawCardsToHand(1, context);
            }
        });
    }
}
export = FlintsAmusements;
