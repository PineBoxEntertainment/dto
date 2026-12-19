import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type DeedCard = require('../deedcard.js');
import MenuPrompt = require('./menuprompt.js');

class DeedStreetSidePrompt extends MenuPrompt<DrawCard, Player, DeedCard, Game> {
    constructor(game: Game, player: Player, deed: DeedCard,
        private onPlay: () => void, private onCancel: () => void) {
        super(game, player, deed, {activePrompt: {}});
    }

    continue() {
        if(this.player === this.game.automaton) {
            const leftNum = 0 - Number(this.player.leftmostLocation()?.order);
            const rightNum = Number(this.player.rightmostLocation()?.order);
            if(rightNum < leftNum) {
                this.rightSide();
            } else {
                this.leftSide();
            }
        } else {
            const leftButton = { text: 'Left', method: 'leftSide', arg: ''};
            const rightButton = { text: 'Right', method: 'rightSide', arg: ''};
            const cancelButton = { text: 'Cancel', method: 'cancel', arg: ''};

            this.game.promptWithMenu(this.player, this, {
                activePrompt: {
                    menuTitle: 'Place ' + this.context.title + ' on Left/Right?',
                    buttons: [leftButton, rightButton, cancelButton]
                },
                source: this.context
            });
        }
    }

    leftSide() {
        this.player.addDeedToLeft(this.context);
        this.onPlay();
        return true;
    }

    rightSide() {
        this.player.addDeedToRight(this.context);
        this.onPlay();
        return true;
    }

    cancel() {
        this.onCancel();
        return true;
    }
}

export = DeedStreetSidePrompt;
