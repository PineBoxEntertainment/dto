import type { ReducerCard, ReducerProperties, ReducerGame, ReducerPlayer, PlayingType } from './types/reducers.js';
import PlayingTypes = require('./Constants/PlayingTypes.js');

class BaseCostReducer<Card extends ReducerCard = ReducerCard, Context = unknown, Game = unknown, Source = unknown> {
    game: Game;
    source: Source;
    playingTypes: PlayingType[] | 'any';
    amount: number | ((card: Card) => number);
    minimum: number | undefined;
    isIncrease: boolean | undefined;

    constructor(game: Game, source: Source, properties: ReducerProperties<Card, Context>) {
        this.game = game;
        this.source = source;
        this.playingTypes = this.buildPlayingTypes(properties);
        this.amount = properties.amount === null || properties.amount === undefined ? 1 : properties.amount;
        this.minimum = properties.minimum;
        this.isIncrease = false;
    }

    buildPlayingTypes(properties: ReducerProperties<Card, Context>) {
        if(!properties.playingTypes || properties.playingTypes === PlayingTypes.Any) {
            return PlayingTypes.Any;
        }
        let playingTypes = Array.isArray(properties.playingTypes) ? properties.playingTypes : [properties.playingTypes];
        return playingTypes;
    }

    canReduce(_playingType: PlayingType, _card: Card, _context?: Context): boolean | undefined {
        return undefined;
    }

    getAmount(card: Card) {
        let currentAmount = (this.isIncrease ? -1 : 1) * Number(this.amount);
        if(typeof(this.amount) === 'function') {
            currentAmount = ((this.isIncrease ? -1 : 1) * this.amount(card)) || 0;
        }

        if(!this.minimum || (Number(card.cost) - currentAmount >= this.minimum)) {
            return currentAmount;
        }
        return Number(card.cost) - this.minimum < 0 ? 0 : Number(card.cost) - this.minimum;
    }

    markUsed() {
    }

    markUnused() {
    }

    isExpired(): boolean | undefined {
        return undefined;
    }

    registerEvents() {
    }

    unregisterEvents() {
    }
}

export = BaseCostReducer;
