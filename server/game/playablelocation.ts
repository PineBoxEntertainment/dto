import PlayingTypes = require('./Constants/PlayingTypes.js');
type PlayingType = typeof PlayingTypes[keyof typeof PlayingTypes];
class PlayableLocation<Card = unknown, Result = boolean> {
    playingType: PlayingType;
    predicate: (card: Card) => Result;

    constructor(playingType: PlayingType, predicate: (card: Card) => Result) {
        this.playingType = playingType;
        this.predicate = predicate;
    }

    contains(card: Card) {
        return this.predicate(card);
    }
}

export = PlayableLocation;
