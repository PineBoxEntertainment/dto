import type {TextDefinitionAction, TextDefinitionCard} from './types/cardText.js';

class CardTextDefinition<Properties extends object = object, Action extends TextDefinitionAction = TextDefinitionAction> {
    actionDefinitions: Properties[];
    actions: Action[];
    constructor() {
        this.actionDefinitions = [];
        this.actions = [];
    }

    action(properties: Properties) {
        this.actionDefinitions.push(properties);
    }

    apply(card: TextDefinitionCard<Properties, Action>) {
        const actions = this.actionDefinitions.map(definition => card.action(definition));
        const appliedActions: Action[] = [];

        for(const action of actions) {
            if(!action) {
                throw new TypeError('Card text definition did not create an action');
            }
            if(action.isEventListeningLocation(card.location)) {
                action.registerEvents();
            }
            appliedActions.push(action);
        }

        this.actions = this.actions.concat(appliedActions);
    }

    unapply(card: TextDefinitionCard<Properties, Action>) {
        for(const action of this.actions) {
            if(action.isEventListeningLocation(card.location)) {
                action.unregisterEvents();
            }

            card.abilities.actions = card.abilities.actions.filter(a => a !== action);
        }
    }
}

export = CardTextDefinition;
