interface EntersPlayEvent<Card> { card: Card }
interface TrackerEmitter<Card> { on(name: string, handler: (event: EntersPlayEvent<Card>) => void): unknown }
class CardEntersPlayTracker<Card = unknown> {
    events: EntersPlayEvent<Card>[];
    static forPhase<Card>(game: TrackerEmitter<Card>, condition?: (event: EntersPlayEvent<Card>) => unknown) {
        return new CardEntersPlayTracker(game, 'onPhaseEnded', condition);
    }

    constructor(game: TrackerEmitter<Card>, endingEvent: string, condition: (event: EntersPlayEvent<Card>) => unknown = () => true) {
        this.events = [];

        game.on('onCardEntersPlay', event => {
            if(condition(event)) {
                this.trackEvent(event);
            }
        });
        game.on(endingEvent, () => this.clearEvents());
    }

    trackEvent(event: EntersPlayEvent<Card>) {
        this.events.push(event);
    }

    clearEvents() {
        this.events = [];
    }
}

export = CardEntersPlayTracker;
