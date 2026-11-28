import AbilityAdapter = require('../GameActions/AbilityAdapter.js');
import SimultaneousAction = require('../GameActions/SimultaneousAction.js');
import type { CostCard, CostPlayer, CostGame, CardCostContext } from '../types/cardCosts.js';
import type { ActionContract, ActionEvent } from '../types/actionComposition.js';
import type { EventNode } from '../types/events.js';

// Use the same adapter/composition constructors as the factory index, with the
// cost context fixed here until the index gains its contextual DSL factories.
export function cardCostAction<Properties extends object, Event extends ActionEvent<Event>>(
    action: ActionContract<Properties & {context: CardCostContext}, Event>, properties: Properties) {
    return new AbilityAdapter<CostCard | import('../townsquarecard.js'), CostPlayer, CostGame, CardCostContext, Properties, Event>(action, properties);
}
export function simultaneousCardCosts(actions: ActionContract<CardCostContext, EventNode>[]) {
    return new SimultaneousAction<CostCard | import('../townsquarecard.js'), CostPlayer, CostGame, CardCostContext>(actions);
}
export function dynamicCardCostAction<Properties extends object, Event extends ActionEvent<Event>>(
    action: ActionContract<Properties & {context: CardCostContext}, Event>, factory: (context: CardCostContext) => Properties) {
    return new AbilityAdapter<CostCard | import('../townsquarecard.js'), CostPlayer, CostGame, CardCostContext, Properties, Event>(action, factory);
}
