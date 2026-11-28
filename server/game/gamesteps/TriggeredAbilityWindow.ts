import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {WindowProperties, WindowChoice, InitiatedPayload, ChosenPayload, TargetingSummary} from '../types/abilityWindows.js';
import type {EventNode} from '../types/events.js';
import type {PromptControl, PromptButton} from '../types/prompts.js';
import uuid = require('uuid');

import BaseAbilityWindow = require('./BaseAbilityWindow.js');
import ReactTimer = require('./ReactTimer.js');
import TriggeredAbilityWindowTitles = require('./TriggeredAbilityWindowTitles.js');

class TriggeredAbilityWindow extends BaseAbilityWindow {
    reactTimer: ReactTimer<EventNode>;
    forceReactPerPlayer: Record<string, boolean | undefined>;
    declare players?: Player[];

    constructor(game: Game, properties: WindowProperties) {
        super(game, properties);

        this.reactTimer = new ReactTimer(this.event, this.abilityType);
        this.forceReactPerPlayer = {};

        for(const player of game.getPlayersInFirstPlayerOrder()) {
            if(this.reactTimer.isEnabled(player)) {
                this.forceReactPerPlayer[player.name] = true;
            }
        }
    }

    continue() {
        if(this.hasAttachedEvents()) {
            this.openWindowForAttachedEvents();
            return false;
        }

        this.gatherChoices();

        this.players = this.filterChoicelessPlayers(this.players || this.game.getPlayersInFirstPlayerOrder());

        if(this.players.length === 0 || this.abilityChoices.length === 0 && !this.forceReactPerPlayer[this.players[0].name]) {
            return true;
        }

        this.promptPlayer(this.players[0]);

        return false;
    }

    filterChoicelessPlayers(players: Player[]) {
        return players.filter(player => this.reactTimer.isEnabled(player) ||
            this.abilityChoices.some(abilityChoice => abilityChoice.player === player && !abilityChoice.ability.usage.isUsed()));
    }

    promptPlayer(player: Player) {
        const choicesForPlayer = this.abilityChoices.filter(choice => choice.player === player);
        const cardsForPlayer = choicesForPlayer.map(choice => choice.card);

        if(player === this.game.automaton) {
            if(this.game.automaton.decideReacts(cardsForPlayer[0], this.event)) {
                const choice = choicesForPlayer.find(choice => choice.card === cardsForPlayer[0]);
                this.chooseAbility(choice);
            }
        } else {
            this.game.promptForSelect(player, {
                activePromptTitle: TriggeredAbilityWindowTitles.getTitleRuntime(this.abilityType, this.event.getPrimaryEvent()),
                isCardEffect: false,
                cardCondition: (card: DrawCard | TownsquareCard) => cardsForPlayer.some(source => source === card),
                cardType: ['dude', 'deed', 'action', 'goods', 'spell', 'outfit', 'legend'],
                additionalButtons: this.getButtons(player),
                additionalControls: this.getAdditionalPromptControls(),
                doneButtonText: 'Pass',
                onSelect: (_player: Player, card: DrawCard | TownsquareCard | (DrawCard | TownsquareCard)[] | undefined) => {
                    const choice = choicesForPlayer.find(choice => choice.card === card);
                    this.chooseAbility(choice);
                    return true;
                },
                onCancel: () => this.pass(),
                onMenuCommand: (player: Player, arg: unknown) => {
                    if(arg === 'pass') {
                        this.pass();
                    } else if(arg === 'passAndPauseForRound') {
                        player.disableTimerForRound();
                        this.pass();
                    }

                    return true;
                }
            });
        }

        this.forceReactPerPlayer[player.name] = false;
    }

    getButtons(player: Player) {
        const buttons: (PromptButton<DrawCard> & {timer?: boolean; timerCancel?: boolean; id?: string})[] = [];

        if(this.reactTimer.isEnabled(player)) {
            buttons.push({ timer: true, arg: 'pass', id: uuid.v1() });
            buttons.push({ text: 'I need more time', timerCancel: true });
            buttons.push({ text: 'Don\'t ask again until end of round', timerCancel: true, arg: 'passAndPauseForRound' });
        }

        return buttons;
    }

    getAdditionalPromptControls() {
        const controls: PromptControl[] = [];
        for(const event of this.event.getConcurrentEvents()) {
            if(event.name === 'onCardAbilityInitiated') {
                if(!isInitiated(event)) {
                    throw new TypeError('An initiated ability requires source and target summaries');
                }
                if(event.targets.length > 0) {
                    controls.push({
                        type: 'targeting',
                        source: event.source.getShortSummary(),
                        targets: event.targets.map(target => target.getShortSummary())
                    });
                }
            } else if(event.name === 'onTargetsChosen') {
                if(!isChosen(event)) {
                    throw new TypeError('A chosen-target event requires ability and target summaries');
                }
                let targets: unknown = event.targets ? event.targets.getTargets() : event.cards;
                if(!Array.isArray(targets)) {
                    if(!targets) {
                        throw new TypeError('Target selection event has no selected targets');
                    }
                    targets = [targets];
                }
                if(!Array.isArray(targets) || !targets.every(isSummary)) {
                    throw new TypeError('Target selection controls require card summaries');
                }
                controls.push({
                    type: 'targeting',
                    source: event.ability.card.getShortSummary(),
                    targets: targets.map(target => target.getShortSummary())
                });
            }
        }

        return controls;
    }

    chooseAbility(choice: WindowChoice | undefined) {
        if(!choice) {
            throw new TypeError('The chosen reaction is no longer available');
        }
        this.resolveAbility(choice.ability, choice.context);

        // Always rotate player order without filtering, in case an ability is
        // triggered that could then make another ability eligible after it is
        // resolved.
        this.players = this.rotatedPlayerOrder(choice.player);
    }

    pass() {
        if(!this.players) {
            throw new TypeError('A reaction window has no active player order');
        }
        this.players.shift();
        return true;
    }

    rotatedPlayerOrder(player: Player) {
        const players = this.game.getPlayersInFirstPlayerOrder();
        const splitIndex = players.indexOf(player);
        const beforePlayer = players.slice(0, splitIndex);
        const afterPlayer = players.slice(splitIndex + 1);
        return afterPlayer.concat(beforePlayer).concat([player]);
    }
}

function isSummary(value: unknown): value is TargetingSummary {
    return !!value && typeof value === 'object' && typeof Reflect.get(value, 'getShortSummary') === 'function';
}
function isInitiated(event: EventNode): event is EventNode & InitiatedPayload {
    const targets: unknown = Reflect.get(event, 'targets');
    return Array.isArray(targets) && targets.every(isSummary) && isSummary(Reflect.get(event, 'source'));
}
function isChosen(event: EventNode): event is EventNode & ChosenPayload {
    const ability: unknown = Reflect.get(event, 'ability');
    const targets: unknown = Reflect.get(event, 'targets');
    const cards: unknown = Reflect.get(event, 'cards');
    return !!ability && typeof ability === 'object' && isSummary(Reflect.get(ability, 'card')) &&
        (!!targets && typeof targets === 'object' && typeof Reflect.get(targets, 'getTargets') === 'function' ||
        isSummary(cards) || Array.isArray(cards) && cards.every(isSummary));
}
export = TriggeredAbilityWindow;
