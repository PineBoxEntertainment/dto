import type Player = require('../player.js');
import type {WindowChoice} from '../types/abilityWindows.js';
import BaseAbilityWindow = require('./BaseAbilityWindow.js');
import TriggeredAbilityWindowTitles = require('./TriggeredAbilityWindowTitles.js');

class TraitTriggeredAbilityWindow extends BaseAbilityWindow {
    continue() {
        if(this.hasAttachedEvents()) {
            this.openWindowForAttachedEvents();
            return false;
        }

        this.gatherChoices();

        if(this.abilityChoices.length === 1) {
            const abilityChoice = this.abilityChoices[0];
            this.resolveAbility(abilityChoice.ability, abilityChoice.context);
            return false;
        }

        if(this.abilityChoices.length > 1) {
            this.promptAbility();
            return false;
        }

        return true;
    }

    promptAbility() {
        const player1 = this.game.getFirstPlayer();
        if(!player1) {
            throw new TypeError('Ordering traits requires a first player');
        }
        const player1Abilities = this.abilityChoices.filter(abilityChoice => abilityChoice.player === player1);

        if(player1Abilities.length > 0) {
            this.promptPlayerAbilities(player1, player1Abilities);
            return;
        }

        if(player1Abilities.length !== this.abilityChoices.length) {
            const player2 = player1.getOpponent();
            const player2Abilities = this.abilityChoices.filter(abilityChoice => abilityChoice.player === player2);
            if(player2Abilities.length) {
                this.promptPlayerAbilities(player2Abilities[0].player, player2Abilities);
            }
        }
    }

    promptPlayerAbilities(player: Player, abilityChoices: WindowChoice[]) {
        if(abilityChoices.length === 1) {
            const abilityChoice = abilityChoices[0];
            this.resolveAbility(abilityChoice.ability, abilityChoice.context);
        } else {
            const buttons = abilityChoices.map(abilityChoice => {
                return { text: abilityChoice.card.title, method: 'chooseAbility', arg: abilityChoice.id, card: abilityChoice.card };
            }).sort((a, b) => a.text !== undefined && b.text !== undefined && a.text > b.text ? 1 : -1);
            this.game.promptWithMenu(player, this, {
                activePrompt: {
                    menuTitle: TriggeredAbilityWindowTitles.getTitleRuntime(this.abilityType, this.event.getPrimaryEvent()),
                    buttons: buttons
                },
                waitingPromptTitle: 'Waiting for opponents to resolve traits'
            });
        }
    }

    chooseAbility(_player: Player, id: string) {
        const choice = this.abilityChoices.find(ability => ability.id === id);

        if(!choice) {
            return false;
        }
        this.resolveAbility(choice.ability, choice.context);

        return true;
    }
}

export = TraitTriggeredAbilityWindow;
