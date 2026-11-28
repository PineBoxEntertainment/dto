import { findOpponent, requireOpponent } from '../../types/cardScripts.js';
import type Player = require('../../player.js');
import type AbilityDsl = require('../../abilitydsl.js');
import DudeCard = require('../../dudecard.js');
import PhaseNames = require('../../Constants/PhaseNames.js');

class HarryHighbinder2 extends DudeCard {
    static code = '26023';
    entersPlay() {
        super.entersPlay();
        this.game.addAlert('warning', '{0}\'s ability only automatically gives a control point, at Sundown, ' +
            'not Town Square control.  It also does not interact with the "check" system.', this);
    }

    setupCardAbilities(ability: typeof AbilityDsl) {
        // This is a half-way hack; it gives the dude with the highest influential party in TS a CP, but not control.
        // Sorry Totem Bros.
        this.persistentEffect({
            condition: () => this.isInTownSquare() && this.game.currentPhase === PhaseNames.Sundown &&
                this.gamelocation === this.game.townsquare.uuid && this.playerControlsTownSquare(),
            match: this.controller,
            effect: ability.effects.modifyPlayerControl(1)
        });
        this.persistentEffect({
            condition: () => this.isInTownSquare() && this.game.currentPhase === PhaseNames.Sundown &&
                this.gamelocation === this.game.townsquare.uuid && this.opponentControlsTownSquare(),
            match: target => target === findOpponent(this.controller),
            effect: ability.effects.modifyPlayerControl(1)
        });
    }

    playerControlsTownSquare() {
        return this.hasTownSquareControl(this.controller);
    }

    opponentControlsTownSquare() {
        return this.hasTownSquareControl(requireOpponent(this.controller));
    }

    hasTownSquareControl(player: Player) {
        const opponent = requireOpponent(player);
        const ts = this.game.townsquare;

        const playerTsInf = this.getLocationInfluence (player, ts);
        const opponentTsInf = this.getLocationInfluence (opponent, ts);

        if(playerTsInf > opponentTsInf) {
            return true;
        }
        return false;
    }

    getLocationInfluence(pl: Player, loc: {uuid: string}) {
        return this.game.getDudesAtLocation(loc.uuid)
            .filter(dude => dude.controller === pl)
            .map(dude => dude.influence ?? 0)
            .reduce((a, b) => a + b, 0);
    }
}

export = HarryHighbinder2;
