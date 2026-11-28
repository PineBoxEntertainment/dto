import type {PromptButton} from './types/prompts.js';

class AnonymousSpectator {
    name: string;
    buttons: PromptButton[];
    menuTitle: string;
    constructor() {
        this.name = 'Anonymous';

        this.buttons = [];
        this.menuTitle = 'Spectator mode';
    }

    getCardSelectionState(_card?: unknown) {
        return {};
    }

    isSpectator() {
        return true;
    }
}

export = AnonymousSpectator;
