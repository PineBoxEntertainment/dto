interface UsageProperties { limit?: number; repeatable?: boolean; isLimitForRound?: boolean }
interface UsageEmitter {
    on(name: string, handler: () => void): unknown;
    removeListener(name: string, handler: () => void): unknown;
}

class AbilityUsage {
    limit: number;
    repeatable: boolean;
    useCount: number;
    resetHandler: () => void;
    eventName: string;
    static createDefault() {
        return new AbilityUsage({ limit: 0, repeatable: true });
    }

    constructor(properties: UsageProperties, playType: readonly string[] | 'any' = []) {
        this.limit = properties.limit ?? 0;
        this.repeatable = !!properties.repeatable;
        if(!this.limit) {
            if(this.repeatable) {
                this.limit = 0;
            } else {
                this.limit = 1;
            }
        }
        this.useCount = 0;
        this.resetHandler = () => this.reset();
        this.eventName = 'onRoundEnded';
        const isShootoutType = ['shootout', 'shootout:join', 'resolution'].some(type => playType.includes(type));
        if(isShootoutType && this.repeatable) {
            if(properties.isLimitForRound) {
                this.eventName = 'onShootoutRoundFinished';
            } else {
                this.eventName = 'onShootoutPhaseFinished';
            }
        }
    }

    isRepeatable() {
        return this.repeatable;
    }

    isUsed() {
        if(this.limit > 0) {
            return this.useCount >= this.limit;
        }
        return !this.isRepeatable();
    }

    increment() {
        this.useCount += 1;
    }

    decrement() {
        this.useCount -= 1;
    }

    reset() {
        this.useCount = 0;
    }

    registerEvents(eventEmitter: UsageEmitter, eventName?: string): void {
        this.eventName = eventName || this.eventName;
        eventEmitter.on(this.eventName, this.resetHandler);
    }

    unregisterEvents(eventEmitter: UsageEmitter): void {
        eventEmitter.removeListener(this.eventName, this.resetHandler);
        this.reset();
    }
}

export = AbilityUsage;
