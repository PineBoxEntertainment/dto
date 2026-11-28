import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
type PullCallback = (card: DrawCard, value: number, suit: string) => unknown;
import BaseStep = require('./basestep.js');

class JokerPrompt extends BaseStep<Game, Player, DrawCard> {
    jokerCard: DrawCard;
    callback: PullCallback;
    selectedValue: number;
    bonusValue: number | null | undefined;
    constructor(game: Game, jokerCard: DrawCard, callback: PullCallback, bonusValue?: number | null) {
        super(game);
        this.jokerCard = jokerCard;
        this.callback = callback;
        this.selectedValue = 13;
        this.bonusValue = bonusValue;
    }

    continue() {
        this.game.promptForValue(this.jokerCard.owner, 'Select joker\'s value', 'selectJokerValue', this, this.jokerCard);
    }

    selectJokerValue(player: Player, arg: string | number) {
        this.selectedValue = +arg;
        if(this.bonusValue) {
            this.selectedValue += this.bonusValue;
        }
        this.game.promptForSuit(player, 'Select joker\'s suit', 'selectJokerSuit', this, this.jokerCard);
        return true;
    }

    selectJokerSuit(_player: Player, arg: string) {
        this.callback(this.jokerCard, this.selectedValue, arg);
        return true;
    }
}

export = JokerPrompt;
