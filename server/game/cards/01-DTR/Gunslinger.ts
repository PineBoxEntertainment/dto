import type Player = require('../../player.js');
import type { EngineCardData } from '../../types/physicalCards.js';
import DudeCard = require('../../dudecard.js');
class Gunslinger extends DudeCard {
    static code = '01146';
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);
        this.game.onceConditional('onDudeLeftPosse', {
            condition: event => event.card === this
        }, () => {
            if (this.location === 'play area') {
                this.removeFromGame();
            }
        });
        this.game.once('onShootoutPhaseFinished', () => {
            if (this.location === 'play area') {
                this.removeFromGame();
            }
        });
    }
    removeFromGame() {
        this.owner.removeCardFromGame(this);
        this.game.addMessage('{0}\'s {1} has left the country (game).', this.controller, this);
    }
}
export = Gunslinger;
