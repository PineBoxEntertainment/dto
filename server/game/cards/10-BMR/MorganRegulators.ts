import {isDudeCard} from '../../types/physicalCards.js';
import {requireDude, requireAbility} from '../../types/cardScripts.js';
import type AbilityDsl = require('../../abilitydsl.js');
import GenericTracker = require('../../EventTrackers/GenericTracker.js');
import GameActions = require('../../GameActions/index.js');
import OutfitCard = require('../../outfitcard.js');

class MorganRegulators extends OutfitCard {
    static code = '18005';
    declare tracker: GenericTracker<object>;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.tracker = GenericTracker.forRound(this.game, 'onShootoutPhaseStarted');
        this.persistentEffect({
            condition: () => !this.tracker.eventHappened(),
            match: this.game.getPlayers(),
            effect: ability.effects.setMaxInfByLocation(5)
        });

        this.action({
            title: 'Morgan Regulators',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose your dude',
                cardCondition: {
                    location: 'play area',
                    controller: 'current',
                    condition: card => isDudeCard(card) && (!card.isInTownSquare())
                },
                cardType: ['dude'],
                gameAction: 'moveDude'
            },
            handler: context => {
                const chosenTarget = requireDude(context.target);
                const resolvedAbility = requireAbility(context);

                this.applyAbilityEffect(resolvedAbility, ability => ({
                    match: chosenTarget,
                    effect: ability.effects.setAsStud()
                }));
                this.game.resolveGameAction(GameActions.moveDude({
                    card: chosenTarget,
                    targetUuid: this.game.townsquare.uuid
                }), context);
                if(chosenTarget.hasHorse() && chosenTarget.booted) {
                    this.game.resolveGameAction(GameActions.unbootCard({ card: chosenTarget }), context);
                    this.game.addMessage('{0} uses {1} to move {2} to Town Square, make them a stud and unboots them',
                        context.player, this, chosenTarget);
                } else {
                    this.game.addMessage('{0} uses {1} to move {2} to Town Square and make them a stud',
                        context.player, this, chosenTarget);
                }
            }
        });
    }
}

export = MorganRegulators;
