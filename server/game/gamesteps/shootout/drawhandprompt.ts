import type {DrawHandCard, DrawHandPlayer, DrawHandGame, DrawCount} from '../../types/drawHands.js';
import type {PromptInfo} from '../../types/prompts.js';
import PhaseNames = require('../../Constants/PhaseNames.js');
import UiPrompt = require('../uiprompt.js');

class DrawHandPrompt<Card extends DrawHandCard = DrawHandCard,
    Player extends DrawHandPlayer<Card> = DrawHandPlayer<Card>, Game extends DrawHandGame<Card, Player> = DrawHandGame<Card, Player>> extends UiPrompt<Card, Player, Game> {
    players: Player[];
    drawCounts: DrawCount<Player>[];
    selectedCards: Record<string, Card[]>;
    promptInfo: PromptInfo;

    constructor(game: Game, drawCounts?: DrawCount<Player>[]) {
        super(game);
        this.players = game.getPlayers();
        this.drawCounts = drawCounts || [];
        if(!drawCounts) {
            this.drawCounts = this.players.map(player => {
                return { player: player, number: 5, handDrawn: false, handRedrawn: false };
            });
        }
        this.selectedCards = {};
        this.players.forEach(player => {
            this.selectedCards[player.name] = [];
            this.updateDrawCount(player);
        });
        this.promptInfo = {};
    }

    activeCondition(player: Player) {
        return !player.drawHandSelected;
    }

    getDrawCount(player: Player) {
        const count = this.drawCounts.find(drawCount => drawCount.player === player);
        if(!count) {
            throw new TypeError('The draw-hand prompt has no count for this player');
        }
        return count;
    }

    activePrompt(player?: Player) {
        if(!player) {
            throw new TypeError('A draw-hand prompt requires an active player');
        }
        if(!this.getDrawCount(player).handDrawn) {
            const drawCount = this.getDrawCount(player);
            return {
                menuTitle: 'Draw shootout hand',
                buttons: [
                    { text: ' + Cards', arg: 'moreCards' },
                    { text: 'Draw ' + drawCount.number + ' Cards', arg: 'draw' },
                    { text: ' - Cards', arg: 'lessCards' }
                ]
            };
        } else if(!this.getDrawCount(player).handRedrawn) {
            return {
                menuTitle: 'Select up to ' + this.getDrawCount(player).redraw + ' cards to redraw',
                buttons: [
                    { arg: 'redraw', text: 'Done' }
                ],
                selectCard: true,
                popupStayOpen: true
            };
        }
        return {
            menuTitle: 'Reveal draw hand?',
            promptInfo: this.promptInfo,
            buttons: [
                { arg: 'revealdraw', text: 'Ready' }
            ],
            popupStayOpen: true
        };
    }

    waitingPrompt() {
        return { menuTitle: 'Waiting for opponent to reveal draw hand' };
    }

    isComplete() {
        return this.players.every(player => player.drawHandSelected);
    }

    continue() {
        if(this.game.currentPhase === PhaseNames.Gambling) {
            // in gambling phase hands are drawn in separate step before this prompt
            this.drawCounts.forEach(drawCount => {
                drawCount.handDrawn = true;
                drawCount.handRedrawn = true;
            });
        }

        return super.continue();
    }

    updateDrawCount(player: Player, amount = 0) {
        const drawCount = this.getDrawCount(player);
        drawCount.number += amount;
        drawCount.number = drawCount.number < 5 ? 5 : drawCount.number;
    }

    onCardClicked(player: Player, card: Card) {
        if(card.location !== 'draw hand') {
            return false;
        }

        if(!this.getDrawCount(player).handRedrawn && this.selectedCards[player.name].length >= Number(this.getDrawCount(player).redraw) &&
            !this.selectedCards[player.name].includes(card)) {
            return false;
        }

        if(!this.selectedCards[player.name].includes(card)) {
            this.selectedCards[player.name].push(card);
        } else {
            this.selectedCards[player.name] = this.selectedCards[player.name].filter(selectedCard => selectedCard !== card);
        }
        player.setSelectedCards(this.selectedCards[player.name]);
    }

    clearSelectedCards(player: Player) {
        this.selectedCards[player.name] = [];
    }

    highlightSelectableCards(player: Player) {
        player.selectCard = true;
        player.setSelectableCards(player.drawHand);
    }

    onMenuCommand(player: Player, arg: unknown) {
        if(arg === 'draw') {
            const drawCount = this.getDrawCount(player);
            player.drawCardsToDrawHand(drawCount.number).thenExecute(() => {
                this.getDrawCount(player).handDrawn = true;
                if(this.getDrawCount(player).redraw === 0) {
                    this.getDrawCount(player).handRedrawn = true;
                } else {
                    this.highlightSelectableCards(player);
                }
            });
            return false;
        }
        if(arg === 'moreCards') {
            this.updateDrawCount(player, 1);
            return false;
        }
        if(arg === 'lessCards') {
            this.updateDrawCount(player, -1);
            return false;
        }
        if(arg === 'redraw') {
            const numberToRedraw = this.selectedCards[player.name].length + player.redrawBonus;
            const playerSelectedCards = [...this.selectedCards[player.name]];
            player.discardCards(playerSelectedCards);
            player.drawCardsToDrawHand(numberToRedraw).thenExecute(() => {
                this.game.addMessage('{0} discards {1} to redraw {2} cards', player, playerSelectedCards, numberToRedraw);
            });
            this.getDrawCount(player).handRedrawn = true;
            this.selectedCards[player.name] = [];
            player.clearSelectedCards();
            player.clearSelectableCards();
            return false;
        }
        if(arg === 'revealdraw') {
            if(player.drawHand.length !== 5 && player.hasCardsToDraw()) {
                player.drawHandSelected = false;
                this.promptInfo.type = 'danger';
                this.promptInfo.message = `Number of cards in draw hand (${player.drawHand.length}) is not 5!`;
                return false;
            }
            this.promptInfo = {};
            player.drawHandSelected = true;
            this.game.addMessage('{0} is ready to reveal their draw hand', player);
            return true;
        }
        return false;
    }

    handleSolo() {
        const automaton = this.game.automaton;
        if(!automaton) {
            throw new TypeError('A Solo draw-hand prompt requires an automaton');
        }
        if(this.game.currentPhase === PhaseNames.Gambling) {
            this.onMenuCommand(automaton, 'revealdraw');
        }
        if('shootout' in this.game && this.game.shootout) {
            const drawCount = this.getDrawCount(automaton);
            automaton.makeDrawHand(drawCount.number, drawCount.redraw);
            automaton.drawHandSelected = true;
        }
    }

    canHandleSolo() {
        return super.canHandleSolo() && this.opponentIsReady();
    }

    private opponentIsReady() {
        if(!this.game.automaton) {
            throw new TypeError('A Solo draw-hand prompt requires an automaton');
        }
        const selected: unknown = Reflect.get(this.game.automaton.getOpponent(), 'drawHandSelected');
        if(selected !== undefined && typeof selected !== 'boolean') {
            throw new TypeError('Draw-hand readiness must be boolean');
        }
        return selected;
    }
}

export = DrawHandPrompt;
