import type Game = require('../../game.js');
import type Player = require('../../player.js');
import DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');
import type TownsquareCard = require('../../townsquarecard.js');
import type Shootout = require('../shootout.js');
import type { CasualtyType, CasualtyContext, CasualtySummary, CasualtyChoice } from '../../types/casualties.js';
import type { PromptSource } from '../../types/prompts.js';
type Target = DrawCard | TownsquareCard;
function requireCard(card: Target | Target[] | undefined): DrawCard {
    if(!(card instanceof DrawCard)) {
        throw new TypeError('Casualty selection requires one physical card');
    }
    return card;
}
import PlayerOrderPrompt = require('../playerorderprompt.js');

/* TODO M2
    Based on the rules, we should firt choose which dudes are aced, which discarded and which sent home (e.g. harrowed)
    Then, once chosen, all the casualties are taken based on the selection order.
    For now, each casualty will be taken right after the card is selected.
*/
class TakeYerLumpsPrompt extends PlayerOrderPrompt<DrawCard, Player, Game> {
    shootout: Shootout;
    source: PromptSource | undefined;
    casualtiesTaken: DrawCard[];
    firstCasualtySelected: boolean;
    firstCasualty: DrawCard | null;

    constructor(game: Game, playerNameOrder: string[] = [], source?: PromptSource) {
        super(game, playerNameOrder);
        if(!game.shootout) {
            throw new TypeError('Taking casualties requires a shootout');
        }
        this.shootout = game.shootout;
        this.source = source;
        this.casualtiesTaken = [];
        this.firstCasualtySelected = false;
        this.firstCasualty = null;
    }

    continue(): boolean {
        if(this.isComplete()) {
            return true;
        }
        if(this.getCurrentCasualties() === 0 || this.requirePosse(this.requirePlayer()).isEmpty()) {
            this.completePlayer();
            return this.continue();
        }
        if(!this.isPossibleToCoverCasualties(this.requirePlayer())) {
            this.game.addAlert('info', '{0} could not cover {1} casualties because of other effects', this.currentPlayer, this.getCurrentCasualties());
            this.completePlayer();
            return this.continue();
        }

        if(this.currentPlayer === this.game.automaton) {
            this.handleSolo(this.shootout);
        } else {
            let firstCasualties: DudeCard[] = [];
            if(!this.firstCasualtySelected) {
                firstCasualties = this.findFirstCasualties(this.requirePlayer());
            }
            if(firstCasualties.length) {
                this.game.promptForSelect(this.requirePlayer(), {
                    activePromptTitle: 'Select first casualty',
                    waitingPromptTitle: 'Waiting for opponent to select first casualty',
                    cardCondition: (card: Target) => card.location === 'play area' &&
                        card.controller === this.currentPlayer && firstCasualties.some(dude => dude === card),
                    onSelect: (player: Player, selected: Target | Target[] | undefined) => {
                        this.firstCasualty = requireCard(selected);
                        this.selectCasualtyType();
                        return true;
                    },
                    source: {title: 'Take Yer Lumps'}
                });
            } else {
                this.firstCasualty = null;
                this.firstCasualtySelected = true;
                this.selectCasualtyType();
            }
        }

        return false;
    }

    selectCasualtyType() {
        const controls = this.firstCasualty ? [{ type: 'card-image', source: this.firstCasualty.getShortSummary() }] : [];
        this.game.promptWithMenu(this.requirePlayer(), this, {
            activePrompt: {
                promptTitle: this.source ? this.source.title : 'Take Yer Lumps',
                promptInfo: { type: 'info', message: `Remaining: ${this.getCurrentCasualties()}`},
                menuTitle: `Select casualty type${this.firstCasualty ? ' for' : ''}`,
                controls,
                buttons: [
                    {
                        text: 'Ace',
                        method: 'selectCasualty',
                        arg: 'ace',
                        disabled: !!this.firstCasualty && !this.canCoverCasualty(this.firstCasualty, this.requirePlayer(), 'ace')
                    },
                    {
                        text: 'Discard',
                        method: 'selectCasualty',
                        arg: 'discard',
                        disabled: !!this.firstCasualty && !this.canCoverCasualty(this.firstCasualty, this.requirePlayer(), 'discard')
                    },
                    {
                        text: 'Send Home',
                        method: 'sendHomeCasualty',
                        disabled: !!this.firstCasualty && !this.canCoverCasualty(this.firstCasualty, this.requirePlayer(), 'sendHome')
                    },
                    {
                        text: 'Done',
                        method: 'done'
                    }
                ]
            }
        });
    }

    getCurrentCasualties() {
        return this.requirePlayer().casualties;
    }

    isPossibleToCoverCasualties(player: Player) {
        return player.cardsInPlay.some((card: DrawCard) => this.canCoverCasualty(card, player, 'discard') ||
            this.canCoverCasualty(card, player, 'ace') ||
            this.canCoverCasualty(card, player, 'sendHome')
        );
    }

    canCoverCasualty(card: Target, player: Player, casualtyType: CasualtyType) {
        return card instanceof DrawCard && card.controller.equals(player) &&
            card.location === 'play area' &&
            this.shootout.isInShootout(card) &&
            card.coversCasualties(casualtyType, this.createContext(card, player)) > 0;
    }

    validateCasualty(player: Player, card: DrawCard, type: CasualtyType, isFirstCasualty = false) {
        const context = this.createContext(card, player);
        const casualtyContext = this.getCasualtyContext(this.shootout, player);
        const numToCover = card.coversCasualties(type, context);
        const maxToCover = card.coversCasualties('any', context);
        const newCasualtiesToCover = casualtyContext.currentCasualtiesNum - numToCover;
        const newMaxCasualties = casualtyContext.maxPossibleCasualties - maxToCover;
        if(newCasualtiesToCover < 0 || (newMaxCasualties < newCasualtiesToCover && numToCover < maxToCover)) {
            const title = newCasualtiesToCover < 0 ? 'Selected casualty will cover more than required. Do you want to continue?' :
                'Selected casualty will not cover required number. Do you want to continue?';
            this.game.promptForYesNo(player, {
                title,
                onYes: (player: Player) => {
                    this.coverCasualty(player, card, type);
                    if(isFirstCasualty) {
                        this.firstCasualty = null;
                        this.firstCasualtySelected = true;
                    }
                    const casualtyTypeText = type === 'sendHome' ? 'sends home' : type + 's';
                    if(newCasualtiesToCover < 0) {
                        this.game.addAlert('danger', '{0} {1} {2} as a casualty; This is more casualties ({3}) than required ({4})!',
                            player, casualtyTypeText, card, numToCover, -1 * newCasualtiesToCover);
                    } else {
                        this.game.addAlert('danger', '{0} {1} {2} as a casualty; This is not enough to cover remaining casualties!',
                            player, casualtyTypeText, card);
                    }
                }
            });
        } else {
            this.coverCasualty(player, card, type);
        }
    }

    getCasualtyContext(shootout: Shootout, player: Player) {
        const casualtyContext: CasualtySummary = {
            currentCasualtiesNum: this.getCurrentCasualties(),
            maxPossibleCasualties: 0
        };
        const context = this.createContext(null, player);
        casualtyContext.availableVictims = this.requirePosse(player, shootout).getCards(card => {
            context.casualty = card;
            const casualtyNum = card.coversCasualties('any', context);
            if(casualtyNum) {
                casualtyContext.maxPossibleCasualties += casualtyNum;
                return true;
            }
            return false;
        });
        return casualtyContext;
    }

    handleSolo(shootout: Shootout = this.shootout) {
        const automaton = this.game.automaton;
        if(!automaton) {
            throw new TypeError('Solo casualties require an automaton');
        }
        const firstCasualty = this.findFirstCasualties(automaton).pop();
        const casualtyContext = this.getCasualtyContext(shootout, automaton);
        const casualties: unknown = automaton.getCasualties(casualtyContext, firstCasualty);
        if(!Array.isArray(casualties) || !casualties.every(isCasualty)) {
            throw new TypeError('Solo casualties require checked casualty choices');
        }
        casualties.forEach(casualty => {
            this.coverCasualty(automaton, casualty.card, casualty.type);
        });
    }

    selectCasualty(player: Player, arg: CasualtyType) {
        if(this.firstCasualty) {
            this.validateCasualty(player, this.firstCasualty, arg, true);
        } else {
            const title = 'Select card to ' + arg + ' to cover casualties';
            this.game.promptForSelect(player, {
                activePromptTitle: title,
                numCards: 1,
                cardCondition: (card: Target) => this.canCoverCasualty(card, player, arg),
                onSelect: (player: Player, selected: Target | Target[] | undefined) => {
                    this.validateCasualty(player, requireCard(selected), arg);
                    return true;
                }
            });
        }

        return true;
    }

    coverCasualty(player: Player, card: DrawCard, type: CasualtyType) {
        this.game.raiseEvent('onCasualtyChosen', {
            player,
            shootout: this.shootout,
            card,
            type
        });
        let numCoveredCasualties = 0;
        if(type === 'ace') {
            numCoveredCasualties = card.coversCasualties('ace');
            if(numCoveredCasualties > 0) {
                player.aceCard(card, { isCasualty: true }, this.createContext(card, player));
            }
        } else if(type === 'discard') {
            numCoveredCasualties = card.coversCasualties('discard');
            if(numCoveredCasualties > 0) {
                player.discardCard(card, { isCasualty: true }, this.createContext(card, player));
            }
        }

        if(numCoveredCasualties > 0) {
            this.modifyCasualties(player, card, numCoveredCasualties);
            this.game.addMessage('{0} {1} {2} to cover {3} casualties ({4} remaining).',
                player, type + 's', card, numCoveredCasualties, player.casualties);
        }
    }

    sendHomeCasualty(player: Player) {
        this.game.promptForSelect(player, {
            activePromptTitle: 'Select card to send home to cover casualties',
            numCards: 1,
            cardCondition: (card: Target) => this.canCoverCasualty(card, player, 'sendHome'),
            onSelect: (player: Player, selected: Target | Target[] | undefined) => {
                const card = requireCard(selected);
                if(!(card instanceof DudeCard)) {
                    throw new TypeError('A send-home casualty requires a dude');
                }
                const numCoveredCasualties = card.coversCasualties('sendHome');
                if(numCoveredCasualties > 0) {
                    this.shootout.sendHome(card, this.createContext(card, player), { isCardEffect: false });
                    this.modifyCasualties(player, card, numCoveredCasualties);
                    this.game.addMessage('{0} sends {1} home to cover {2} casualties ({3} remaining).',
                        player, card, numCoveredCasualties, player.casualties);
                }
                return true;
            }
        });

        return true;
    }

    modifyCasualties(player: Player, card: DrawCard, numCoveredCasualties: number) {
        player.coverCasualties(numCoveredCasualties);
        this.casualtiesTaken.push(card);
    }

    findFirstCasualties(player: Player) {
        const posse = this.requirePosse(player);
        return posse.getDudes(dude => dude.isSelectedAsFirstCasualty()) || [];
    }

    done() {
        if(!this.firstCasualtySelected) {
            return true;
        }
        if(this.requirePlayer().casualties > 0) {
            this.game.addAlert('danger', '{0} ends `Take Yer Lumps` step with {1} casualties remaining!', this.currentPlayer, this.requirePlayer().casualties);
        }
        this.completePlayer();
        return true;
    }

    completePlayer() {
        this.game.raiseEvent('onTakenCasualties', {
            player: this.currentPlayer,
            shootout: this.shootout,
            casualtiesTaken: this.casualtiesTaken
        });
        this.resetCasualtyTracking();
        super.completePlayer();
    }

    resetCasualtyTracking() {
        this.firstCasualtySelected = false;
        this.firstCasualty = null;
        this.casualtiesTaken = [];
    }

    private requirePlayer() {
        const player = this.currentPlayer;
        if(!player) {
            throw new TypeError('Taking casualties requires an active player');
        }
        return player;
    }

    private requirePosse(player: Player, shootout = this.shootout) {
        const posse = shootout.getPosseByPlayer(player);
        if(!posse) {
            throw new TypeError('Taking casualties requires a participating posse');
        }
        return posse;
    }

    createContext(card: DrawCard | null, player: Player): CasualtyContext {
        return {
            game: this.game,
            shootout: this.shootout,
            player: player,
            source: this.source,
            casualty: card,
            isCasualty: true
        };
    }
}

function isCasualty(value: unknown): value is CasualtyChoice {
    if(!value || typeof value !== 'object') {
        return false;
    }
    const card: unknown = Reflect.get(value, 'card'), type: unknown = Reflect.get(value, 'type');
    return card instanceof DrawCard && (type === 'ace' || type === 'discard' || type === 'sendHome');
}
export = TakeYerLumpsPrompt;
