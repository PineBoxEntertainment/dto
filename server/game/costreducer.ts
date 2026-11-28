import type { ReducerCard, ReducerProperties, ReducerGame, ReducerPlayer, PlayingType } from './types/reducers.js';
import AbilityUsage = require('./abilityusage.js');
import BaseCostReducer = require('./basecostreducer.js');
import PlayingTypes = require('./Constants/PlayingTypes.js');

class CostReducer<Card extends ReducerCard = ReducerCard, Context = unknown, Game extends ReducerGame = ReducerGame, Source = unknown> extends BaseCostReducer<Card, Context, Game, Source> {
    uses: number;
    usage: AbilityUsage;
    match: (card: Card, context: Context | undefined) => unknown;

    constructor(game: Game, source: Source, properties: ReducerProperties<Card, Context>) {
        super(game, source, properties);
        this.uses = 0;
        this.usage = new AbilityUsage({ limit: properties.limit || 0, repeatable: true });
        this.match = properties.match || (() => true);
        this.isIncrease = properties.isIncrease;
        this.registerEvents();
    }

    canReduce(playingType: PlayingType | undefined, card: Card, context?: Context) {
        if(this.usage && this.usage.isUsed()) {
            return false;
        }

        return (playingType !== undefined && this.playingTypes.includes(playingType) || this.playingTypes.includes(PlayingTypes.Any)) && !!this.match(card, context);
    }

    markUsed() {
        if(this.usage) {
            this.usage.increment();
        }
    }

    markUnused() {
        if(this.usage) {
            this.usage.decrement();
        }        
    }

    isExpired() {
        return !!this.usage && this.usage.isUsed() && !this.usage.isRepeatable();
    }

    registerEvents() {
        if(this.usage) {
            this.usage.registerEvents(this.game);
        }
    }

    unregisterEvents() {
        if(this.usage) {
            this.usage.unregisterEvents(this.game);
        }
    }
}

export = CostReducer;
