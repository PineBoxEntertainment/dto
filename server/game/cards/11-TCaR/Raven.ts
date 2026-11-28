import { findOpponent, requireShootout, requireDude, requireCard, requireAbility } from '../../types/cardScripts.js';
import type DudeCard = require('../../dudecard.js');
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import PhaseNames = require('../../Constants/PhaseNames.js');
import LegendCard = require('../../legendcard.js');
class Raven extends LegendCard {
    static code = '19004';
    declare private permanentBulletGiven?: boolean;
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.game.shootout && this.controller.equals(requireShootout(this.game).leaderPlayer) &&
                requireShootout(this.game).getPosseStat(this.controller, 'bullets') < requireShootout(this.game).getPosseStat(findOpponent(this.controller), 'bullets'),
            match: this.owner,
            effect: [
                ability.effects.modifyPosseStudBonus(-2)
            ]
        });
        this.persistentEffect({
            condition: () => this.game.currentPhase === PhaseNames.Sundown &&
                this.ravenHasEnoughOccupiedDeeds(),
            match: this.owner,
            effect: ability.effects.modifyPlayerControl(1)
        });
        this.action({
            title: 'Raven',
            playType: ['noon'],
            cost: ability.costs.bootSelf(),
            target: {
                activePromptTitle: 'Choose an in-town deed',
                cardCondition: { location: 'play area', controller: 'any', condition: card => !card.isOutOfTown() },
                cardType: ['deed']
            },
            handler: context => {
                const chosenTarget = requireCard(context.target);
                const resolvedAbility = requireAbility(context);
                this.untilEndOfRound(resolvedAbility, ability => ({
                    condition: () => this.game.shootout &&
                        chosenTarget.equals(this.game.getShootoutLocationCard()),
                    match: context.player,
                    effect: ability.effects.modifyPosseShooterBonus(2)
                }));
                this.game.addMessage('{0} uses {1} to give their shooter +2 bullets during shootouts in {2}', context.player, this, chosenTarget);
                const eventHandler = () => {
                    const eligibleDudes = this.game.getDudesAtLocation(chosenTarget.uuid).filter(dude => dude.permanentBullets <= 0);
                    const givePermBullets = (card: DudeCard) => {
                        if (card.permanentBullets <= 0 && !this.permanentBulletGiven) {
                            this.game.addMessage('{0} gives +1 permanent bullets to {1} thanks to {2}', context.player, card, this);
                            card.modifyBullets(1);
                            this.permanentBulletGiven = true;
                        }
                    };
                    if (eligibleDudes.length === 1) {
                        givePermBullets(eligibleDudes[0]);
                    }
                    else if (eligibleDudes.length > 1) {
                        this.game.promptForSelect(context.player, {
                            activePromptTitle: 'Select a dude to get permanent bullet',
                            waitingPromptTitle: 'Waiting for opponent to select dude',
                            cardCondition: card => isDudeCard(card) && (eligibleDudes.includes(card)),
                            cardType: 'dude',
                            onSelect: (player, card) => {
                                const selectedCard = requireDude(card);
                                givePermBullets(selectedCard);
                                return true;
                            },
                            source: this
                        });
                    }
                };
                this.game.onceConditional('onShootoutPhaseFinished', {
                    condition: event => chosenTarget.equals(this.game.findLocation(event.shootout.gamelocation)?.locationCard) &&
                        context.player.equals(event.shootout.winner)
                }, eventHandler);
                this.game.once('onRoundEnded', () => {
                    this.permanentBulletGiven = false;
                });
                this.game.once('onSundownAfterVictoryCheck', () => {
                    if (chosenTarget.controller.equals(context.player) && !chosenTarget.owner.equals(context.player)) {
                        eventHandler();
                    }
                });
            }
        });
    }
    ravenHasEnoughOccupiedDeeds() {
        const opponent = this.controller.getOpponent();
        const opposingLocations = findOpponent(this.controller)?.locations || [];
        const allLocations = this.controller.locations.concat(opposingLocations);
        const inTownDeeds = allLocations.map(loc => loc.locationCard).filter(card => card.getType() === 'deed' && !card.isOutOfTown());
        const occupation: Record<string, number> = {};
        inTownDeeds.forEach(deed => {
            if (!deed.controller.equals(deed.owner)) {
                if (occupation[deed.controller.name]) {
                    occupation[deed.controller.name] += 1;
                }
                else {
                    occupation[deed.controller.name] = 1;
                }
            }
        });
        return (occupation[this.controller.name] || 0) >= (occupation[opponent.name] || 0);
    }
}
export = Raven;
