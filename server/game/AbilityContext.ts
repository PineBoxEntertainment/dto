import ResolvedTargets = require('./gamesteps/ResolvedTargets.js');
import type { AbilityPlayType } from './types/resolution.js';
import type { AbilityContextProperties, CostCardState, SavedCostCardInfo, CostHistory, CostEntry,
    ResolutionStage, TargetValue, NamedSelection } from './types/abilities.js';

class AbilityContext<Game = unknown, Player = unknown, Source = unknown, Ability = unknown,
    Costs extends object = Record<string, unknown>, Targets extends object = Record<string, unknown>> {
    ability: Ability | undefined;
    game: Game;
    source: Source;
    player: Player;
    costs: Partial<Costs> & { ghostrock?: number; bootKfDude?: boolean; savedCardsInfo?: SavedCostCardInfo<Source & CostCardState>[]; bootLeader?: Targets[keyof Targets] } = {};
    costValues: CostHistory<Costs> = {};
    declare selectedCards?: Targets[keyof Targets][];
    targets = new ResolvedTargets<Targets, Player>();
    resolutionStage: ResolutionStage = 'effect';
    declare originalLocation?: import('./types/gameActions.js').CardLocation;
    declare usedGRSources?: Record<string, import('./types/ghostRock.js').GhostRockPayment[]>;
    declare usedReducers?: Record<string, import('./types/paymentCosts.js').PaidReducer[]>;
    declare grCost?: number;
    declare xValue?: number;
    declare causedByPlayType?: AbilityPlayType;
    declare disableIcon?: 'hourglass' | 'usd' | 'screenshot' | 'ban-circle';
    declare abilityDeactivated?: boolean;
    declare targetParent?: Targets[keyof Targets];
    declare caster?: import('./dudecard.js');
    declare difficulty?: number | null;
    declare totalPullValue?: number;
    declare kfDude?: import('./dudecard.js');
    declare pull?: import('./types/techniques.js').PullInfo;
    cardToUpgrade: Source | null | undefined;
    comboNumber: number | undefined;
    declare target?: TargetValue<Targets[Extract<'target', keyof Targets>]>;
    declare choosingPlayer?: Player;
    declare opponent?: Player;
    declare chosenPlayer?: Player;
    declare currentTargetSelection?: NamedSelection<Targets, Player>;

    constructor(properties: AbilityContextProperties<Game, Player, Source, Ability>) {
        this.ability = properties.ability;
        this.game = properties.game;
        this.source = properties.source;
        this.player = properties.player;
        this.cardToUpgrade = properties.cardToUpgrade;
        this.comboNumber = properties.comboNumber;
    }

    addCost<Name extends Exclude<Extract<keyof Costs, string>, 'savedCardsInfo'>>(name: Name, value: Costs[Name]): void {
        // Array.isArray does not express this conditional generic to TS. The
        // assertion is limited to the one-level normalization performed here.
        const values = (Array.isArray(value) ? value : [value]) as CostEntry<Costs[Name]>[];
        this.costValues[name] = (this.costValues[name] || []).concat(values);
        this.costs[name] = value;
    }

    getCostValuesFor<Name extends Exclude<Extract<keyof Costs, string>, 'savedCardsInfo'>>(name: Name): CostEntry<Costs[Name]>[] {
        return this.costValues[name] || [];
    }

    saveCostCardsInfo(cards: (Source & CostCardState)[]): void {
        this.costs.savedCardsInfo = cards.map(card => ({
            card, booted: card.booted,
            // Preserve the source's more specific parent type in the snapshot.
            parent: card.parent as (Source & CostCardState)['parent']
        }));
    }
}
export = AbilityContext;
