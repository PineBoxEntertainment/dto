import type Player = require('../../player.js');
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
class MarciaRidge extends DudeCard {
    static code = '09018';
    setupCardAbilities(ability: typeof AbilityDsl) {
        this.persistentEffect({
            targetController: 'any',
            condition: () => this.isInTownSquare() && this.isPlayerControllingTownSquare(),
            match: card => card.getType() === 'deed' && this.game.townsquare.isAdjacent(card.gamelocation),
            effect: ability.effects.canUseControllerAbilities(this, player => !!player && typeof player === 'object' && 'equals' in player && typeof player.equals === 'function' && !!player.equals(this.controller))
        });
    }
    isPlayerControllingTownSquare() {
        let opponent = this.game.getPlayers().find(player => player === this.controller.getOpponent());
        let playerTSDudes = this.game.townsquare.getDudes().filter(dude => dude && dude.controller.equals(this.controller));
        let opponentTSDudes = this.game.townsquare.getDudes().filter(dude => dude && dude.controller.equals(opponent));
        return playerTSDudes.reduce((memo, dude) => memo + Number(dude.influence), 0) > opponentTSDudes.reduce((memo, dude) => memo + Number(dude.influence), 0);
    }
}
export = MarciaRidge;
