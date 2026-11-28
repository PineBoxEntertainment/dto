import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type AbilityContext = require('../AbilityContext.js');
type PlayAction = ReturnType<DrawCard['getPlayActions']>[number];
type PlayChoiceContext = import('../types/standardPlay.js').StandardPlayContext;
import BaseStep = require('./basestep.js');

class PlayActionPrompt extends BaseStep<Game, Player, DrawCard> {
    player: Player;
    playActions: PlayAction[];
    context: PlayChoiceContext;
    constructor(game: Game, player: Player, playActions: PlayAction[], context: PlayChoiceContext) {
        super(game);
        this.player = player;
        this.playActions = playActions;
        this.context = context;
    }

    continue() {
        var index = 0;
        var buttons = this.playActions.map(action => {
            var button = { text: action.title, method: 'selectAction', arg: index };
            index++;
            return button;
        });

        this.game.promptWithMenu(this.player, this, {
            activePrompt: {
                menuTitle: 'Play ' + this.context.source.title + ':',
                buttons: buttons
            },
            source: this.context.source,
            hideSourceFromOpponents: true
        });
    }

    selectAction(_player: Player, index: number) {
        var playAction = this.playActions[index];
        if(!playAction) { throw new TypeError('The selected play action is unavailable'); }
        this.context.ability = playAction;
        this.game.resolveAbility(playAction, this.context);
        return true;
    }
}

export = PlayActionPrompt;
