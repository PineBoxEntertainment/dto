import { requireAbility } from '../../types/cardScripts.js';
import { isDudeCard } from '../../types/physicalCards.js';
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class JohnnyRingo extends DudeCard {
    static code = '21032';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            condition: () => this.johnnyRingoCondition(),
            match: this.game.getPlayers(),
            effect: ability.effects.onlyShooterContributes()
        });
        this.action({
            title: 'Johnny Ringo',
            playType: ['shootout'],
            message: context => this.game.addMessage('{0} uses {1} to prevent dudes to be chosen or affected by their opponent\'s abilities', context.player, this),
            handler: context => {
                const resolvedAbility = requireAbility(context);
                this.lastingEffect(resolvedAbility, ability => ({
                    until: {
                        onShootoutRoundFinished: () => true
                    },
                    targetController: 'any',
                    condition: () => true,
                    match: card => isDudeCard(card) && card.isParticipating(),
                    effect: [
                        ability.effects.cannotBeAffected('opponent', () => true, 'any', 'react'),
                        ability.effects.cannotBeAffected('opponent', () => true, 'any', 'resolution'),
                        ability.effects.cannotBeAffectedByShootout('opponent'),
                        ability.effects.cannotBeTargeted('opponent', context => context.ability &&
                            ['shootout', 'resolution', 'react'].some(type => type === context.ability?.playTypePlayed(context)))
                    ]
                }));
            }
        });
    }
    johnnyRingoCondition() {
        if (!this.game.shootout) {
            return false;
        }
        const johnnyPosse = this.game.shootout.getPosseByPlayer(this.controller);
        if (!johnnyPosse) {
            return false;
        }
        return this.isWanted() && this.isParticipating() && johnnyPosse.getDudes().length === 1;
    }
}
export = JohnnyRingo;
