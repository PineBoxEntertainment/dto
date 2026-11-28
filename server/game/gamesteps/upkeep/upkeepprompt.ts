import {requireAutomaton} from '../../types/roundPrompts.js';
import type {PromptData} from '../../types/prompts.js';
import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame} from '../../types/roundPrompts.js';
import PlayerOrderPrompt = require('../playerorderprompt.js');

class UpkeepPrompt<Card extends RoundPromptCard = RoundPromptCard, Player extends RoundPromptPlayer<Card> = RoundPromptPlayer<Card>,
    Game extends RoundPromptGame<Card, Player> = RoundPromptGame<Card, Player>> extends PlayerOrderPrompt<Card, Player, Game> {
    title: string;
    selectedCards: Card[];
    constructor(game: Game) {
        super(game);
        this.title = 'Select Cards to fire' ;
        this.selectedCards = [];
    }

    activeCondition(player: Player) {
        return super.activeCondition(player) &&
            !player.upkeepPaid && this.getCardsWithUpkeep(player).length > 0;
    }

    skipCondition(player: Player | null | undefined) {
        if(!player) {
            throw new TypeError('Upkeep prompt requires a player');
        }
        return !!player.upkeepPaid || this.getCardsWithUpkeep(player).length === 0;
    }

    activePrompt(player: Player): PromptData<Card> {
        const requiredGR = this.getRequiredUpkeep(player);
        const promptInfo = requiredGR > 0 ? { type: 'danger', message: `${requiredGR} GR missing`} : {};
        return {
            promptTitle: 'Payday',
            menuTitle: this.title,
            promptInfo,
            buttons: [
                { arg: 'selected', text: 'Done' }
            ],
            selectCard: true
        };
    }

    waitingPrompt() {
        return { menuTitle: 'Waiting for opponent to pay upkeep' };
    }

    continue() {
        if(super.continue()) {
            return true;
        }
        if(!this.currentPlayer) {
            throw new TypeError('Upkeep prompt requires a current player');
        }
        this.highlightSelectableCards(this.currentPlayer);
        return false;
    }

    onCardClicked(player: Player, card: Card) {
        if(!card.controller.equals(player) || card.location !== 'play area' || !card.upkeep) {
            return false;
        }

        if(!this.selectedCards.includes(card)) {
            this.selectedCards.push(card);
        } else {
            this.selectedCards = this.selectedCards.filter(selectedCard => selectedCard !== card);
        }
        player.setSelectedCards(this.selectedCards);
    }

    highlightSelectableCards(player: Player) {
        player.selectCard = true;
        player.setSelectableCards(this.getCardsWithUpkeep(player));
    }

    onMenuCommand(player: Player, arg?: unknown) {
        if(arg === 'manualForAutomaton') {
            player = requireAutomaton<Card, Player>(this.game);
        }
        const upkeep = player.determineUpkeep(this.selectedCards);
        const difference = this.getRequiredUpkeep(player, upkeep);
        if(difference > 0) {
            return false;
        }
        if(this.selectedCards.length) {
            this.discardCards(player, this.selectedCards, () => {
                this.payUpkeepAndComplete(player, upkeep);
            });
        } else {
            this.payUpkeepAndComplete(player, upkeep);
        }
        return true;
    }

    payUpkeepAndComplete(player: Player, upkeep: number) {
        if(upkeep === 0) {
            this.game.addMessage('{0} does not pay any upkeep', this.currentPlayer);
        } else {
            player.payUpkeep(upkeep);
            this.game.addMessage('{0} has paid upkeep of {1} GR', player, upkeep);
        }
        this.selectedCards = [];
        player.clearSelectedCards();
        player.clearSelectableCards();
        super.completePlayer();
    }

    discardCards(player: Player, cards: Card[], callback: () => void) {
        if(cards.length > 0) {
            player.discardCards(cards, callback, { isUpkeep: true });
            this.game.addMessage('{0} discards {1} so that they do not have to pay upkeep for them', player, cards);
        }
    }

    getRequiredUpkeep(player: Player, upkeep?: number) {
        const totalUpkeep = upkeep || player.determineUpkeep(this.selectedCards);
        const difference = totalUpkeep - player.ghostrock;
        return difference < 0 ? 0 : difference;
    }

    getCardsWithUpkeep(player: Player) {
        return player.cardsInPlay.filter(card => card.upkeep);
    }

    handleSolo() {
        const requiredUpkeep = this.getRequiredUpkeep(requireAutomaton<Card, Player>(this.game));
        if(requiredUpkeep > 0) {
            this.selectedCards = requireAutomaton<Card, Player>(this.game).getCardsToDiscardForUpkeep(this.getCardsWithUpkeep(requireAutomaton<Card, Player>(this.game))) || [];
        }
        if(!this.onMenuCommand(requireAutomaton<Card, Player>(this.game))) {
            this.game.addAlert('warn', '{0} could not pay the upkeep, please resolve manually', this.currentPlayer);
            const opponent = requireAutomaton<Card, Player>(this.game).getOpponent();
            const player = this.game.getPlayers().find(player => player === opponent);
            if(!player) {
                throw new TypeError('Solo upkeep requires a human opponent');
            }
            this.game.promptWithMenu(player, this, {
                activePrompt: {
                    menuTitle: `Resolve upkeep for ${requireAutomaton<Card, Player>(this.game).name} manually`,
                    buttons: [
                        { text: 'Done', method: 'onMenuCommand', arg: 'manualForAutomaton' }
                    ]
                },
                source: this
            });
        }
    }

    canHandleSolo() {
        return super.canHandleSolo() && this.currentPlayer === this.game.automaton;
    }
}

export = UpkeepPrompt;
