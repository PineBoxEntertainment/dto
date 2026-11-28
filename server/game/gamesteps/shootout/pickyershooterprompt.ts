import type Game = require('../../game.js');
import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import type TownsquareCard = require('../../townsquarecard.js');
import DudeCard = require('../../dudecard.js');
import type {PossePromptShootout} from '../../types/possePrompts.js';
import PlayerOrderPrompt = require('../playerorderprompt.js');

class PickYerShooterPrompt extends PlayerOrderPrompt<DrawCard, Player, Game> {
    shootout: PossePromptShootout;
    constructor(game: Game, playerNameOrder: string[] = []) {
        super(game, playerNameOrder);
        if(!game.shootout) {
            throw new TypeError('Picking a shooter requires a shootout');
        }
        this.shootout = game.shootout;
    }

    continue() {
        if(!this.isComplete()) {
            const currentPlayer = this.currentPlayer;
            if(!currentPlayer) {
                throw new TypeError('Picking a shooter requires an active player');
            }
            this.game.raiseEvent('onShooterToBePicked', { player: currentPlayer });
            const availableDudes = currentPlayer.cardsInPlay.filter((card: DrawCard): card is DudeCard =>
                card instanceof DudeCard && card.getType() === 'dude' &&
                !!this.shootout.isInShootout(card) &&
                !card.cannotBePickedAsShooter());
            if(currentPlayer.equals(this.game.automaton)) {
                if(!this.game.automaton) {
                    throw new TypeError('A Solo shooter choice requires an automaton');
                }
                const shooter: unknown = this.game.automaton.pickShooter(availableDudes);
                if(!(shooter instanceof DudeCard)) {
                    throw new TypeError('A Solo shooter selection requires one dude');
                }
                this.pickShooter(this.game.automaton, shooter);
            } else {
                this.game.promptForSelect(currentPlayer, {
                    activePromptTitle: 'Select Yer Shooter',
                    autoSelect: true,
                    cardCondition: (card: DrawCard | TownsquareCard) => availableDudes.some(dude => dude === card),
                    onSelect: (player: Player, card: DrawCard | TownsquareCard | (DrawCard | TownsquareCard)[] | undefined) => {
                        if(!(card instanceof DudeCard)) {
                            throw new TypeError('A shooter selection requires one dude');
                        }
                        this.pickShooter(player, card);
                        return true;
                    }
                });
            }
        }

        return this.isComplete();
    }

    pickShooter(player: Player, shooter: DudeCard) {
        this.game.raiseEvent('onShooterPicked', { card: shooter, player: player }, (event: {card: DudeCard; player: Player}) => {
            this.shootout.pickShooter(event.card);
            this.game.addMessage('{0} picks {1} as shooter', event.player, event.card);
        });
        this.completePlayer();
    }
}

export = PickYerShooterPrompt;
