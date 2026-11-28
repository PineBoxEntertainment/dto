import type {ReactableEvent, ReactionTimerPlayer} from '../types/timers.js';

class ReactTimer<Event extends ReactableEvent = ReactableEvent> {
    event: Event;
    abilityType: string;
    constructor(event: Event, abilityType: string) {
        this.event = event;
        this.abilityType = abilityType;
    }

    isEnabled(player: ReactionTimerPlayer<Event>) {
        return player.isTimerEnabled() && this.isReactableEvent(player);
    }

    isReactableEvent(player: ReactionTimerPlayer<Event>) {
        return this.event.getConcurrentEvents().some(event => {
            return (
                !event.cancelled &&
                event.name === this.event.name &&
                this.isActionEligibleForEvent(player, event)
            );
        });
    }

    isActionEligibleForEvent(player: ReactionTimerPlayer<Event>, event: ReactableEvent) {
        if(player.noTimer || !player.hand.length) {
            return false;
        }
        const actionsEnabled = player.timerSettings.actions && this.hasActionReaction(player);
        if(event.name === 'onAbilityResolutionStarted' && this.abilityType === 'beforereaction' && !event.context) {
            throw new TypeError('Ability resolution requires a context');
        }
        const shootoutAbilitiesEnabled = event.name === 'onAbilityResolutionStarted' &&
            this.abilityType === 'beforereaction' &&
            event.context?.player !== player &&
            player.timerSettings.shootoutAbilities &&
            ['shootout', 'shootout:join', 'resolution'].includes(String(this.playType(event)));

        return actionsEnabled || shootoutAbilitiesEnabled;
    }
    private hasActionReaction(player: ReactionTimerPlayer<Event>) {
        if(!player.allCards) {
            throw new TypeError('Reaction timers require initialized player cards');
        }
        return player.allCards.some(card => card.getType() === 'action' && card.hasReactionFor(this.event, this.abilityType));
    }
    private playType(event: ReactableEvent) {
        if(!event.ability) {
            throw new TypeError('Ability resolution requires an ability');
        }
        return event.ability.playTypePlayed();
    }
}

export = ReactTimer;
