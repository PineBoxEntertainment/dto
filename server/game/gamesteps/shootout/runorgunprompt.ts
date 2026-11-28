import type Game = require('../../game.js');
import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');
import type TownsquareCard = require('../../townsquarecard.js');
import type {CasualtyShootout, FleeContext} from '../../types/casualties.js';
import type {MovementOptions} from '../../types/movementActions.js';
import PlayerOrderPrompt = require('../playerorderprompt.js');

class RunOrGunPrompt extends PlayerOrderPrompt<DrawCard, Player, Game> {
    shootout: CasualtyShootout;
    constructor(game: Game, playerNameOrder: string[] = []) {
        super(game, playerNameOrder);
        if(!game.shootout) {
            throw new TypeError('Fleeing requires a shootout');
        }
        this.shootout = game.shootout;
    }

    continue(): boolean {
        if(this.isComplete()) {
            return true;
        }
        const player = this.currentPlayer;
        if(!player) {
            throw new TypeError('Fleeing requires an active player');
        }
        const context = { game: this.game, player };
        const options = { isCardEffect: false, reason: 'fleeing' };
        const currentPlayerPosse = this.shootout.getPosseByPlayer(player);
        if(!currentPlayerPosse) {
            throw new TypeError('Fleeing requires the player’s posse');
        }
        if(currentPlayerPosse.isEmpty() || player.dudesCannotFlee() ||
            currentPlayerPosse.getDudes().every(dude => (dude.cannotFlee() || !dude.allowGameAction('sendHome', context, options)))) {
            this.completePlayer();
            return this.continue();
        }

        if(this.currentPlayer === this.game.automaton) {
            this.handleSolo(context, options);
            this.completePlayer();
            return this.continue();
        }
        this.runOrGun(context, options);

        return false;
    }

    runOrGun(context: FleeContext, options: MovementOptions) {
        this.game.promptForSelect(context.player, {
            activePromptTitle: 'Select dudes to flee the shootout',
            multiSelect: true,
            numCards: 0,
            additionalButtons: [
                { text: 'All dudes run', arg: 'allrun' }
            ],
            cardCondition: (card: DrawCard | TownsquareCard) => card instanceof DudeCard && card.controller.equals(this.currentPlayer) &&
                card.location === 'play area' &&
                this.canFleeFromShootout(card, context, options),
            onSelect: (_player: Player, selected: DrawCard | TownsquareCard | (DrawCard | TownsquareCard)[] | undefined) => {
                const cards = requireDudes(selected);
                this.flee(cards, context, options);
                return true;
            },
            onCancel: () => {
                this.completePlayer();
                return true;
            },
            onMenuCommand: (player: Player) => {
                this.shootout.actOnPlayerPosse(player, card => {
                    if(!card.cannotFlee()) {
                        this.shootout.sendHome(card, context, options);
                    }
                });
                this.completePlayer();
                return true;
            }
        });
    }

    canFleeFromShootout(card: DrawCard, context: FleeContext, options: MovementOptions) {
        return card instanceof DudeCard && card.getType() === 'dude' &&
            !card.cannotFlee() &&
            this.shootout.isInShootout(card) &&
            card.allowGameAction('removeFromPosse', context, options) &&
            (card.isAtHome() || card.allowGameAction('moveDude', context, options));
    }

    handleSolo(context: FleeContext = this.requireContext(), options: MovementOptions = {}) {
        const automaton = this.game.automaton;
        if(!automaton) {
            throw new TypeError('Solo fleeing requires an automaton');
        }
        const dudesThatCanFlee = automaton.cardsInPlay.filter((card: DrawCard): card is DudeCard =>
            card instanceof DudeCard && !!this.canFleeFromShootout(card, context, options));
        const fleeingDudes: unknown = automaton.getDudesToFlee(dudesThatCanFlee);
        this.flee(requireDudes(fleeingDudes), context, options);
    }

    private requireContext(): FleeContext {
        const player = this.currentPlayer;
        if(!player) {
            throw new TypeError('Fleeing requires an active player');
        }
        return {game: this.game, player};
    }

    flee(cards: DudeCard[], context: FleeContext, options: MovementOptions) {
        cards.forEach(card => this.shootout.sendHome(
            card,
            context,
            options
        ));
    }
}

function requireDudes(cards: unknown): DudeCard[] {
    if(!Array.isArray(cards) || !cards.every((card): card is DudeCard => card instanceof DudeCard)) {
        throw new TypeError('Fleeing requires a dude collection');
    }
    return cards;
}
export = RunOrGunPrompt;
