import type { ReducerCard, ReducerProperties, ReducerGame, ReducerPlayer, PlayingType } from './types/reducers.js';
import BaseCostReducer = require('./basecostreducer.js');
import PlayingTypes = require('./Constants/PlayingTypes.js');

class SingleCostReducer<Card extends ReducerCard = ReducerCard, Context = unknown, Game = unknown, Source = unknown, Player extends ReducerPlayer = ReducerPlayer> extends BaseCostReducer<Card, Context, Game, Source> {
    player: Player;
    card: Card;
    used: boolean;

    constructor(game: Game, player: Player, source: Source, properties: ReducerProperties<Card, Context> & {card: Card}) {
        super(game, source, properties);
        this.player = player;
        this.card = properties.card;
        this.amount = properties.amount || 1;
        this.used = false;
    }

    canReduce(playingType: PlayingType, card: Card) {
        return (this.playingTypes === PlayingTypes.Any || this.playingTypes.includes(playingType)) && card === this.card;
    }

    markUsed() {
        this.player.removeCostReducer(this);
        this.used = true;
    }

    markUnused() {
        this.player.addCostReducer(this);
        this.used = false;   
    }

    isExpired() {
        return this.used;
    }

    registerEvents() {
    }

    unregisterEvents() {
    }
}

export = SingleCostReducer;
