import type Game = require('../../game.js');
import type Player = require('../../player.js');
import type DrawCard = require('../../drawcard.js');
import DudeCard = require('../../dudecard.js');
import type Shootout = require('../shootout.js');
import type {PosseTarget} from '../../types/possePrompts.js';
import type {PromptButton} from '../../types/prompts.js';
import GameActions = require('../../GameActions/index.js');
import UiPrompt = require('../uiprompt.js');

class ShootoutPossePrompt extends UiPrompt<DrawCard, Player, Game> {
    shootout: Shootout;
    player: Player;
    activePromptTitle: string;
    constructor(game: Game, shootout: Shootout, player: Player) {
        super(game);
        this.shootout = shootout;
        this.player = player;
        this.activePromptTitle = 'Select dudes to join posse';
    }

    continue() {
        if(!this.isComplete()) {
            if(this.player.otherDudesCannotJoin()) {
                this.joinLeaderAndMark(this.player);
                this.complete();
            } else {
                if(!this.player.equals(this.game.automaton)) {
                    this.handleDefaultJoin();
                } else {
                    this.handleSolo();
                }
            }
        }
        return this.isComplete();
    }

    handleDefaultJoin() {
        const additionalButtons: PromptButton<DrawCard>[] = [];
        if(this.shootout.isJob() && this.shootout.options.jobAbility?.posseCondition) {
            additionalButtons.push({ text: 'Cancel', arg: 'cancel' });
        }
        this.game.promptForSelect(this.player, {
            activePromptTitle: this.activePromptTitle,
            multiSelect: true,
            numCards: 0,
            isCardEffect: false,
            additionalButtons: additionalButtons,
            cardCondition: (card: PosseTarget) => card instanceof DudeCard && card.getType() === 'dude' &&
                card.location === 'play area' &&
                card.controller.equals(this.player) &&
                (!card.equals(this.shootout.mark) || this.shootout.isJob()) &&
                !card.equals(this.shootout.leader) &&
                !card.isParticipating() &&
                card.requirementsToJoinPosse().canJoin &&
                !card.cannotJoinPosse(this.shootout.getPosseByPlayer(this.player)),
            onSelect: (player: Player, dudeSelection: PosseTarget | PosseTarget[] | undefined) => {
                if(!Array.isArray(dudeSelection) || !dudeSelection.every((card): card is DudeCard => card instanceof DudeCard)) {
                    throw new TypeError('Posse formation requires a dude collection');
                }
                this.formPosse(player, dudeSelection);
                return true;
            },
            onCancel: (player: Player) => {
                if(player.equals(this.shootout.leaderPlayer) && !this.passesJobCondition()) {
                    return true;
                }
                if(this.shootout.isJob() && this.shootout.opposingPlayer === player) {
                    this.shootout.endShootout();
                } else {
                    this.joinLeaderAndMark(player);
                }
                this.complete();
                return true;
            },
            onMenuCommand: () => {
                this.shootout.cancelled = true;
                this.complete();
                return true;
            },
            source: this.shootout.isJob() ? this.shootout.options.jobAbility?.card : undefined
        });
    }

    handleSolo() {
        if(this.player !== this.game.automaton || !this.game.automaton) {
            throw new TypeError('Solo posse selection requires the automaton player');
        }
        const dudes: unknown = this.game.automaton.getDudesToFormPosse(this.shootout);
        if(!Array.isArray(dudes) || !dudes.every((card): card is DudeCard => card instanceof DudeCard)) {
            throw new TypeError('Solo posse selection requires a dude collection');
        }
        this.formPosse(this.player, dudes);
    }

    formPosse(player: Player, dudes: DudeCard[]) {
        if(player.equals(this.shootout.leaderPlayer) && !this.passesJobCondition(dudes)) {
            return true;
        }
        this.joinLeaderAndMark(player);
        //Do not move to posse yet, it will be done once both posses are selected (Shootout.gatherPosses())
        dudes.forEach(dude =>
            this.game.resolveGameAction(GameActions.joinPosse({
                card: dude,
                options: {
                    isCardEffect: false,
                    moveToPosse: false,
                    doNotPutBounty: true
                }
            }))
        );
        if(player.equals(this.shootout.leaderPlayer)) {
            this.game.raiseEvent('onLeaderPosseFormed', { shootout: this.shootout });
            this.game.addMessage('{0} with {1} as leader forms their posse including dudes: {2}', player, this.shootout.leader, dudes);
        } else {
            if(!this.shootout.isJob()) {
                this.game.addMessage('{0} with {1} as mark forms their posse including dudes: {2}', player, this.shootout.mark, dudes);
            } else {
                this.game.addMessage('{0} is opposing a job marking {1} and forms their posse including dudes: {2}', player, this.shootout.mark, dudes);
            }
        }
        this.complete();
    }

    joinLeaderAndMark(player: Player) {
        //Leader and mark (if not job because in job mark does not have to be in posse) join posses first.
        if(player.equals(this.shootout.leaderPlayer)) {
            this.game.resolveGameAction(GameActions.joinPosse({
                card: this.shootout.leader,
                options: {
                    isCardEffect: false,
                    moveToPosse: false,
                    doNotPutBounty: true
                }
            }));
        } else if(!this.shootout.isJob()) {
            this.game.resolveGameAction(GameActions.joinPosse({
                card: this.requireMarkDude(),
                options: {
                    isCardEffect: false,
                    moveToPosse: false,
                    doNotPutBounty: true
                }
            }));
        }
    }

    private requireMarkDude() {
        if(!(this.shootout.mark instanceof DudeCard)) {
            throw new TypeError('A callout mark joining a posse must be a dude');
        }
        return this.shootout.mark;
    }

    passesJobCondition(dudeSelection: DudeCard[] = []) {
        if(!this.shootout.isJob() || !this.shootout.options.jobAbility ||
            !this.shootout.options.jobAbility.posseCondition) {
            return true;
        }
        if(this.shootout.options.jobAbility.posseCondition(this.shootout, dudeSelection)) {
            const context = this.shootout.options.jobAbility.context;
            if(!context) {
                throw new TypeError('A job requires its initiating context');
            }
            this.game.markActionAsTaken(context);
            return true;
        }
        this.activePromptTitle = 'Your posse does not pass Job condition! Select dudes to join posse';
        return false;
    }
}

export = ShootoutPossePrompt;
