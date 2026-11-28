import type { PromptCard, PromptButton, PromptControl, PromptInfo, PromptData } from './types/prompts.js';

type Summary<Card extends PromptCard> = ReturnType<Card['getShortSummary']>;
type StoredButton<Card extends PromptCard> = PromptButton<Summary<Card>>;
type ButtonState<Card extends PromptCard> = Omit<StoredButton<Card>, 'disabled'> & { disabled?: boolean };

class PlayerPromptState<Card extends PromptCard = PromptCard> {
    selectCard = false;
    selectOrder = false;
    popupStayOpen = false;
    menuTitle = '';
    promptTitle: string | undefined = '';
    buttons: StoredButton<Card>[] = [];
    controls: PromptControl[] = [];
    promptInfo: PromptInfo | undefined = {};
    selectableCards: Card[] = [];
    selectedCards: Card[] = [];

    setSelectedCards(cards?: Card[] | null) {
        this.selectedCards = cards || [];
    }
    clearSelectedCards() {
        this.selectedCards = [];
    }
    setSelectableCards(cards?: Card[] | null) {
        this.selectableCards = cards || [];
    }
    clearSelectableCards() {
        this.selectableCards = [];
    }

    setPromptInfo(type: string, message: string) {
        // setPrompt can replace promptInfo with undefined. Retain that lifecycle
        // constraint rather than silently manufacturing info after such a prompt.
        if(!this.promptInfo) {
            throw new TypeError('Prompt info must be initialized before setting its fields');
        }
        this.promptInfo.type = type;
        this.promptInfo.message = message;
    }
    clearPromptInfo() {
        this.promptInfo = {};
    }

    setPrompt(prompt: PromptData<Card>) {
        this.selectCard = prompt.selectCard || false;
        this.selectOrder = prompt.selectOrder || false;
        this.popupStayOpen = prompt.popupStayOpen || false;
        this.menuTitle = prompt.menuTitle || '';
        this.promptTitle = prompt.promptTitle;
        this.promptInfo = prompt.promptInfo;
        this.buttons = (prompt.buttons || []).map(button => {
            if(button.card) {
                const {card, ...properties} = button;
                // TypeScript sees the constraint's unknown return at this call;
                // retain the concrete card method's declared summary type.
                const summary = card.getShortSummary() as Summary<Card>;
                return Object.assign({text: card.title, arg: card.uuid, card: summary}, properties);
            }
            // This branch has no card to serialize and retains the original
            // button object, including its live disabled callback.
            return button as StoredButton<Card>;
        });
        this.controls = prompt.controls || [];
    }

    cancelPrompt() {
        this.selectCard = false;
        this.menuTitle = '';
        this.buttons = [];
        this.controls = [];
        this.clearPromptInfo();
    }

    getCardSelectionState(card: Card) {
        const selectable = this.selectableCards.includes(card);
        const index = this.selectedCards.indexOf(card);
        const result = {
            // Retain the legacy selected flag until its callers are migrated.
            selected: card.selected || index !== -1,
            selectable,
            unselectable: this.selectCard && !selectable
        };
        return index !== -1 && this.selectOrder ? Object.assign({order: index + 1}, result) : result;
    }

    getState() {
        return { selectCard: this.selectCard, selectOrder: this.selectOrder, popupStayOpen: this.popupStayOpen,
            menuTitle: this.menuTitle, promptTitle: this.promptTitle, promptInfo: this.promptInfo,
            buttons: this.buttons.map(button => this.getButtonState(button)), controls: this.controls };
    }

    getButtonState(button: StoredButton<Card>): ButtonState<Card> {
        if(button.disabled) {
            const disabled = typeof button.disabled === 'function' ? button.disabled() : button.disabled;
            return Object.assign({}, button, { disabled: !!disabled });
        }
        // A function is always truthy, so this branch contains only false or
        // undefined and preserves the original object as before.
        return button as ButtonState<Card>;
    }
}

export = PlayerPromptState;
