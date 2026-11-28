import type { TargetSelection, TargetValue } from './types/abilities.js';

/** Represents a card or player selected during targeting. */
class AbilityChoiceSelection<Choice = unknown, Player = unknown, Name extends string = string>
implements TargetSelection<Choice, Player, Name> {
    choosingPlayer: Player;
    eligibleChoices: Choice[];
    targetingType?: string;
    name: Name;
    resolved = false;
    cancelled = false;
    value: TargetValue<Choice> = null;

    constructor(options: { choosingPlayer: Player; eligibleChoices: Choice[]; targetingType?: string; name: Name }) {
        this.choosingPlayer = options.choosingPlayer;
        this.eligibleChoices = options.eligibleChoices;
        this.targetingType = options.targetingType;
        this.name = options.name;
    }

    hasNoChoices() {
        return this.eligibleChoices.length === 0;
    }
    isEligible(choice: Choice) {
        return this.eligibleChoices.includes(choice);
    }

    hasValue(): this is this & { value: Choice | Choice[] } {
        if(Array.isArray(this.value)) {
            return this.value.length !== 0;
        }
        return !!this.value;
    }

    resolve(value: TargetValue<Choice>): void {
        this.resolved = true;
        this.value = value;
    }

    reject(): void {
        this.resolved = true;
        this.value = null;
    }

    cancel(): void {
        this.cancelled = true;
        this.reject();
    }
}
export = AbilityChoiceSelection;
