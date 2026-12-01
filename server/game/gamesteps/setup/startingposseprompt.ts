import {requireAutomaton} from '../../types/roundPrompts.js';
import type {PromptData, PromptInfo} from '../../types/prompts.js';
import type {RoundPromptCard, RoundPromptPlayer, RoundPromptGame} from '../../types/roundPrompts.js';
import PlayingTypes = require('../../Constants/PlayingTypes.js');
import AllPlayerPrompt = require('../allplayerprompt.js');

class StartingPossePrompt<Card extends RoundPromptCard = RoundPromptCard, Player extends RoundPromptPlayer<Card> = RoundPromptPlayer<Card>,
    Game extends RoundPromptGame<Card, Player> = RoundPromptGame<Card, Player>> extends AllPlayerPrompt<Card, Player, Game> {
    validPosse: boolean;
    constructor(game: Game) {
        super(game);
        this.validPosse = false;
    }

    completionCondition(player: Player) {
        return player.posse;
    }

    activePrompt(player: Player): PromptData<Card> {
        const errMessage = this.validateStartingPosse(player);
        const promptInfo: PromptInfo = {};
        if(errMessage) {
            this.validPosse = false;
            promptInfo.type = 'danger';
            promptInfo.message = errMessage;
        } else {
            this.validPosse = true;
        }
        return {
            menuTitle: 'Select Starting Posse',
            promptInfo,
            buttons: [
                { arg: 'selected', text: 'Done' }
            ]
        };
    }

    waitingPrompt() {
        return { menuTitle: 'Waiting for opponent to select starting posse' };
    }

    onMenuCommand(player: Player) {
        if(this.validPosse) {
            this.roundUpPosse(player);
        }
    }

    handleSolo() {
        this.roundUpPosse(requireAutomaton<Card, Player>(this.game));
    }

    validateStartingPosse(player: Player) {
        const startingDudesSize = player.hand.reduce((size, card) => {
            if(card.getType() === 'dude') {
                return size + card.startingSize;
            }
            return size;
        }, 0);
        if(startingDudesSize > 5) {
            return `Too many cards (${startingDudesSize}) in starting gang`;
        }
        if(player.hand.some(card => card.getType() === 'deed' && !card.isCore())) {
            return 'Only Core deeds can be in the starting gang';
        }
        const startingCoreDeeds = player.hand.filter(card => card.isCore());
        if(startingCoreDeeds.length > 1) {
            return `Too many Core deeds (${startingCoreDeeds.length}) in starting gang`;
        }
        if(startingCoreDeeds.length && !['NONE', player.getFaction()].includes(startingCoreDeeds[0].getCoreFaction?.() || '')) {
            return `Core deed faction (${startingCoreDeeds[0].getCoreFaction?.() || ''}) does not match player faction`;
        }
        const startingGrifterSize = player.hand.reduce((size, card) => {
            if(card.getType() === 'dude' && card.hasKeyword('grifter')) {
                return size + card.startingSize;
            }
            return size;
        }, 0);
        if(startingGrifterSize > player.availableGrifterActions) {
            return `Too many Grifters (${startingGrifterSize}) in starting gang`;
        }
        // Preserve the existing reducer, which does not return its sum.
        const posseCost = player.hand.reduce<number | undefined>((aggregator, card) => {
            const reducedCost = player.getReducedCost(PlayingTypes.Setup, card, player.createContext());
            // Preserve the existing discarded aggregation during lint cleanup.
            void (Number(aggregator) + reducedCost);
            return undefined;
        }, 0);
        if(Number(posseCost) > player.ghostrock) {
            return `Starting gang cost (${posseCost}) is greater than starting GR (${player.ghostrock})`;
        }
        for(const startingCard of player.hand) {
            if(!startingCard.startingCondition()) {
                return `Card ${startingCard.title} does not match starting condition`;
            }
            if(player.hand.find(card => card.code === startingCard.code && card !== startingCard && card.isUnique())) {
                return 'Starting multiple copies of unique card';
            }
        }
    }

    roundUpPosse(player: Player) {
        player.startPosse();
        this.game.addMessage('{0} has rounded up their starting posse', player);
    }
}

export = StartingPossePrompt;
