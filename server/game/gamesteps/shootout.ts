import type Game = require('../game.js');
import type Player = require('../player.js');
import type BaseCard = require('../basecard.js');
import type DrawCard = require('../drawcard.js');
import type DudeCard = require('../dudecard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {PhaseIdentifier} from '../types/phases.js';
import type {MovementOptions} from '../types/movementActions.js';
import type {FleeContext} from '../types/casualties.js';
import type {QueuedStep} from '../types/pipeline.js';
import type {ShootoutOptions, ShootoutRestriction, ShootoutLocation, ShootoutTiebreak, ShootoutEvents} from '../types/shootouts.js';
type PosseAction = (dude: DudeCard) => unknown;
import Phase = require('./phase.js');
import PickYerShooterPrompt = require('./shootout/pickyershooterprompt.js');
import ShootoutPossePrompt = require('./shootout/shootoutposseprompt.js');
import TakeYerLumpsPrompt = require('./shootout/takeyerlumpsprompt.js');
import SimpleStep = require('./simplestep.js');
import RunOrGunPrompt = require('./shootout/runorgunprompt.js');
import {ShootoutStatuses, BountyType} from '../Constants/index.js';
import DrawHandPrompt = require('./shootout/drawhandprompt.js');
import ShootoutPosse = require('./shootout/shootoutposse.js');
import GameActions = require('../GameActions/index.js');
import ChooseYesNoPrompt = require('./ChooseYesNoPrompt.js');
import PlayWindow = require('./playwindow.js');
import PhaseNames = require('../Constants/PhaseNames.js');
import NullLocation = require('../nulllocation.js');

// Pseudo phase which is not part of the main pipeline.
class Shootout extends Phase<DrawCard, Player, Game> {
    isInShootoutRounds = false;
    round: number;
    highNoonPhase: PhaseIdentifier | '';
    options: ShootoutOptions;
    leader: DudeCard;
    mark: DrawCard | TownsquareCard;
    gamelocation: string;
    leaderPlayerName: string;
    declare opposingPlayerName?: string;
    leaderPosse: ShootoutPosse;
    declare opposingPosse?: ShootoutPosse;
    loserCasualtiesMod: number;
    jobSuccessful: boolean | null;
    jobUnopposed: boolean;
    winningPlayer: Player | null | undefined;
    headlineUsed: boolean;
    cancelled: boolean;
    shootoutLoseWinOrder: string[];
    remainingSteps: QueuedStep<Player, DrawCard>[];
    abilityRestrictions: ShootoutRestriction[];
    declare leaderOpponentOrder?: (string | undefined)[];
    declare winner?: Player | null;
    declare loser?: Player | null;
    declare useInfluence?: boolean;
    declare controller?: undefined;
    constructor(game: Game, phase: PhaseIdentifier | '', leader: DudeCard, mark: DrawCard | TownsquareCard, options: ShootoutOptions = { isJob: false }) {
        super(game, PhaseNames.Shootout);
        this.round = 0;

        // TODO: Rebrand the "shootout" to be a posse-based phase that includes both jobs and shootouts.
        this.isInShootoutRounds = false;

        this.highNoonPhase = phase;
        this.options = options;
        this.leader = leader;
        this.mark = mark;
        this.gamelocation = mark.gamelocation;
        this.leader.shootoutStatus = ShootoutStatuses.LeaderPosse;
        this.leaderPlayerName = this.leader.controller.name;
        this.leaderPosse = new ShootoutPosse(this, this.requireLeader(), true);
        if(!this.isJob()) {
            this.mark.shootoutStatus = ShootoutStatuses.MarkPosse;
            this.opposingPlayerName = this.requireMarkControllerName();
            this.opposingPosse = new ShootoutPosse(this, this.requireOpponent(), false);
        } else if(this.mark) {
            this.mark.shootoutStatus = ShootoutStatuses.CalledOut;
        }

        this.loserCasualtiesMod = 0;
        this.jobSuccessful = null;
        this.jobUnopposed = false;
        this.winningPlayer = null;
        this.headlineUsed = false;
        this.cancelled = false;
        this.shootoutLoseWinOrder = [];
        this.remainingSteps = [];
        this.abilityRestrictions = [];
        if(!options.isSimulation) {
            this.initialise([
                new SimpleStep(this.game, () => this.initialiseLeaderPosse()),
                new SimpleStep(this.game, () => this.gatherLeaderPosse()),
                new SimpleStep(this.game, () => this.initialiseOpposingPosse()),
                new SimpleStep(this.game, () => this.gatherOpposingPosse()),
                new SimpleStep(this.game, () => this.raisePossesFormedEvent()),
                new SimpleStep(this.game, () => this.breakinAndEnterin()),
                new SimpleStep(this.game, () => this.beginShootoutRound())
            ]);
        }
    }

    initialiseLeaderPosse() {
        this.queueStep(new ShootoutPossePrompt(this.game, this, this.requireLeader()));
    }

    initialiseOpposingPosse() {
        if(this.cancelled) {
            return;
        }
        if(!this.isJob()) {
            this.queueStep(new ShootoutPossePrompt(this.game, this, this.requireOpponent()));
        } else {
            const opponentIdentity = this.requireLeader().getOpponent();
            if(this.game.getNumberOfPlayers() < 2) {
                this.endShootout();
            } else {
                const participatingOpponent = this.game.getPlayers().find((player: Player) => player === opponentIdentity);
                if(!participatingOpponent) {
                    throw new TypeError('An opposed job requires a participating opponent');
                }
                const opponent: Player = participatingOpponent;
                if(this.game.getDudesInPlay(opponent, (card: DudeCard) => card.requirementsToJoinPosse().canJoin).length) {
                    this.opposingPlayerName = opponent.name;
                    if(opponent === this.game.automaton) {
                        if(this.requireAutomaton().decideJobOpposing(this)) {
                            this.handleJobOpposing(opponent, true);
                        } else {
                            this.handleJobOpposing(opponent, false);
                        }
                    } else {
                        this.game.queueStep(new ChooseYesNoPrompt(this.game, opponent, {
                            title: 'Do you want to oppose?',
                            onYes: () => this.handleJobOpposing(opponent, true),
                            onNo: () => this.handleJobOpposing(opponent, false),
                            promptInfo: {
                                type: 'info',
                                message: `Job in "${this.getLocationTitle()}"`
                            },
                            source: this.requireJob().card
                        }));
                    }
                } else {
                    this.handleJobOpposing(opponent, false, true);
                }
            }
        }
        this.leaderOpponentOrder = [this.leader.controller.name, this.opposingPlayerName];
    }

    handleJobOpposing(opponent: Player, isOpposing: boolean, noDudesToOppose = false) {
        if(isOpposing) {
            this.opposingPosse = new ShootoutPosse(this, opponent);
            this.queueStep(new ShootoutPossePrompt(this.game, this, opponent));
            this.queueStep(new SimpleStep(this, () => {
                if(this.mark.getType() !== 'dude') {
                    this.mark.shootoutStatus = ShootoutStatuses.None;
                }
            }));
        } else {
            const text = noDudesToOppose ? '{0} does not have any available dudes to oppose job {1}' :
                '{0} decides to not oppose job {1}';
            this.game.addAlert('info', text, opponent, this.requireJob().card);
            this.jobUnopposed = true;
            this.endShootout();
        }
    }

    raisePossesFormedEvent() {
        if(this.cancelled) {
            return;
        }
        if(!this.jobUnopposed) {
            this.raiseShootoutEvent('onPossesFormed', { shootout: this });
        }
    }

    get leaderPlayer(): Player | null | undefined {
        if(!this.game || !this.leaderPlayerName) {
            return null;
        }
        return this.game.getPlayerByName(this.leaderPlayerName);
    }

    get opposingPlayer(): Player | null | undefined {
        if(!this.game || !this.opposingPlayerName) {
            return null;
        }
        return this.game.getPlayerByName(this.opposingPlayerName);
    }

    get shootoutLocation(): ShootoutLocation | NullLocation {
        return this.game.findLocation(this.gamelocation) || new NullLocation();
    }

    isJob() {
        return this.options.isJob;
    }

    resetForTheRound() {
        this.winner = null;
        this.loser = null;
        this.resetModifiers();
        if(this.leaderPosse) {
            this.leaderPosse.resetForTheRound();
        }
        if(this.opposingPosse) {
            this.opposingPosse.resetForTheRound();
        }
    }

    resetModifiers() {
        this.requireLeader().rankModifier = this.requireLeader().persistentRankModifier;
        this.requireLeader().casualties = 0;
        if(this.opposingPlayer) {
            this.requireOpponent().rankModifier = this.requireOpponent().persistentRankModifier;
            this.requireOpponent().casualties = 0;
        }
    }

    beginShootoutRound() {
        if(this.checkEndCondition()) {
            return;
        }
        this.isInShootoutRounds = true;
        this.remainingSteps = [
            new SimpleStep(this.game, () => this.resetForTheRound()),
            new SimpleStep(this.game, () => this.shootoutPlays()),
            new SimpleStep(this.game, () => this.pickYerShooterStep()),
            new SimpleStep(this.game, () => this.draw()),
            new SimpleStep(this.game, () => this.game.revealHands()),
            new SimpleStep(this.game, () => this.resolutionPlays()),
            new SimpleStep(this.game, () => this.determineWinner()),
            new SimpleStep(this.game, () => this.casualtiesAndRunOrGun())
        ];

        this.round += 1;
        this.raiseShootoutEvent('onShootoutRoundStarted');
        this.queueStep(new SimpleStep(this.game, () => {
            if(!this.checkEndCondition()) {
                if(this.remainingSteps.length !== 0) {
                    const step = this.remainingSteps.shift();
                    if(!step) {
                        throw new TypeError('A shootout round requires its next step');
                    }
                    this.queueStep(step);
                    return false;
                }
            } else {
                return true;
            }
        }));
        this.queueStep(new SimpleStep(this, () => this.chamberAnotherRound()));
    }

    startPhase() {
        for(const player of this.game.getPlayers()) {
            player.phase = this.name;
        }
        this.raiseShootoutEvent('onShootoutPhaseStarted', { shootout: this });
        const phaseName = this.isJob() ? 'Job' : 'Shootout';
        this.game.addAlert('phasestart', phaseName + ' started!');
    }

    endPhase(isCancel = false) {
        this.raiseShootoutEvent('onShootoutPhaseFinished', {
            phase: this.name,
            shootout: this,
            winner: this.winningPlayer
        });
        this.game.currentPhase = this.highNoonPhase;
        const attackingPlayer = this.requireLeader();
        const defendingPlayer = this.opposingPlayer;
        attackingPlayer.phase = this.highNoonPhase;
        if(defendingPlayer) {
            defendingPlayer.phase = this.highNoonPhase;
        }

        this.actOnAllParticipants(dude => dude.shootoutStatus = ShootoutStatuses.None);
        this.leader.shootoutStatus = ShootoutStatuses.None;
        this.mark.shootoutStatus = ShootoutStatuses.None;
        this.resetModifiers();
        if(this.isJob()) {
            if(this.cancelled) {
                this.requireJob().unpayCosts(this.requireJob().context);
            } else {
                this.raiseShootoutEvent('onDudesReturnAfterJob', { job: this }, event => {
                    event.job.actOnLeaderPosse(card => {
                        if(!card.doesNotReturnAfterJob()) {
                            event.job.sendHome(card, {
                                game: this.game, player: this.requireLeader()
                            }, {
                                isCardEffect: false, isAfterJob: true
                            });
                        }
                    });
                });
            }
            this.requireJob().setResult(this.jobSuccessful, this);
            this.requireJob().reset();
        }
        this.queueStep(new SimpleStep(this.game, () => {
            this.game.endShootout(isCancel);
            const phaseName = this.isJob() ? 'Job' : 'Shootout';
            this.game.addAlert('phasestart', phaseName + ' ended!');
        }));
    }

    endShootout(recordStatus = true) {
        if(this.cancelled) {
            return;
        }
        this.isInShootoutRounds = false;
        if(!this.isJob()) {
            if((!this.opposingPosse || this.opposingPosse.isEmpty()) &&
                this.leaderPosse && !this.leaderPosse.isEmpty()) {
                this.winningPlayer = this.leaderPlayer;
            }
            if((!this.leaderPosse || this.leaderPosse.isEmpty()) &&
                this.opposingPosse && !this.opposingPosse.isEmpty()) {
                this.winningPlayer = this.opposingPlayer;
            }
            return;
        }
        if(recordStatus) {
            this.recordJobStatus();
        }
    }

    queueStep(step: QueuedStep<Player, DrawCard>) {
        this.pipeline.queueStep(step);
    }

    getPosseByPlayer(player: Player | null | undefined) {
        if(!player) {
            return;
        }
        if(player.equals(this.leaderPlayer)) {
            return this.leaderPosse;
        }
        if(player.equals(this.opposingPlayer)) {
            return this.opposingPosse;
        }
    }

    getParticipants() {
        const dudes = this.opposingPosse ? this.opposingPosse.getDudes() : [];
        return this.leaderPosse ? this.leaderPosse.getDudes().concat(dudes) : dudes;
    }

    getPosseStat(player: Player | null | undefined, stat: string) {
        const posse = this.getPosseByPlayer(player);
        return posse ? posse.getTotalStat(stat) : 0;
    }

    isInLeaderPosse(card: BaseCard | TownsquareCard) {
        return this.leaderPosse && this.leaderPosse.isInPosse(card);
    }

    isInOpposingPosse(card: BaseCard | TownsquareCard) {
        return this.opposingPosse && this.opposingPosse.isInPosse(card);
    }

    isInShootout(card: BaseCard | TownsquareCard) {
        return this.isInLeaderPosse(card) || this.isInOpposingPosse(card);
    }

    isShooter(dude: DudeCard, checkLeader = true, checkOpposing = true) {
        return (checkLeader && this.leaderPosse && this.leaderPosse.shooter && this.leaderPosse.shooter.equals(dude)) ||
            (checkOpposing && this.opposingPosse && this.opposingPosse.shooter && this.opposingPosse.shooter.equals(dude));
    }

    getPosseSize(player: Player) {
        const posse = this.getPosseByPlayer(player);
        return posse ? posse.posse.length : 0;
    }

    belongsToLeaderPlayer(dude: DudeCard) {
        return dude.controller.name === this.leaderPlayerName;
    }

    belongsToOpposingPlayer(dude: DudeCard) {
        return dude.controller.name === this.opposingPlayerName;
    }

    checkEndCondition() {
        return this.cancelled ||
            !this.leaderPosse ||
            !this.opposingPosse ||
            this.leaderPosse.isEmpty() ||
            this.opposingPosse.isEmpty();
    }

    getLeaderDrawCount() {
        return {
            player: this.requireLeader(),
            number: 5 + Number(this.leaderPosse.getStudBonus()),
            redraw: this.leaderPosse.getDrawBonus()
        };
    }

    getOpposingDrawCount() {
        return {
            player: this.requireOpponent(),
            number: 5 + Number(this.requireOpposingPosse().getStudBonus()),
            redraw: this.requireOpposingPosse().getDrawBonus()
        };
    }

    sendHome(card: DudeCard, context: FleeContext, options: MovementOptions = {}, callback: () => unknown = () => true): import('../types/events.js').EventNode {
        const updatedOptions = Object.assign(options, { fromPosse: true });
        return this.game.resolveGameAction(GameActions.sendHome({ card: card, options: updatedOptions }), context).thenExecute(() => callback());
    }

    addToPosse(dude: DudeCard) {
        if(this.belongsToLeaderPlayer(dude)) {
            this.leaderPosse.addToPosse(dude);
        } else if(this.belongsToOpposingPlayer(dude)) {
            this.requireOpposingPosse().addToPosse(dude);
        }
    }

    removeFromPosse(dude: DudeCard) {
        if(this.belongsToLeaderPlayer(dude) && this.leaderPosse) {
            this.leaderPosse.removeFromPosse(dude);
        } else if(this.belongsToOpposingPlayer(dude) && this.opposingPosse) {
            this.opposingPosse.removeFromPosse(dude);
        }
        if(this.jobSuccessful === null) {
            this.recordJobStatus();
        }
    }

    gatherLeaderPosse() {
        this.actOnLeaderPosse(dude => this.moveDudeToMark(dude));
    }

    gatherOpposingPosse() {
        if(!this.checkEndCondition()) {
            this.actOnOpposingPosse(dude => this.moveDudeToMark(dude));
            this.raiseShootoutEvent('onShootoutPossesGathered');
        }
    }

    moveDudeToMark(dude: DudeCard) {
        const dudeMoveOptions = dude.getMoveOptions();
        if(dudeMoveOptions.moveToPosse) {
            if(!dude.moveToShootoutLocation(dudeMoveOptions)) {
                this.removeFromPosse(dude);
            }
        }
    }

    shootoutPlays() {
        this.queueStep(new PlayWindow(this.game, 'shootout plays', 'Make Shootout plays'));
    }

    pickYerShooterStep() {
        this.queueStep(new PickYerShooterPrompt(this.game, this.requirePlayerOrder()));
    }

    pickShooter(dude: DudeCard) {
        if(this.isInLeaderPosse(dude)) {
            this.leaderPosse.pickShooter(dude);
            return;
        }
        if(this.isInOpposingPosse(dude)) {
            this.requireOpposingPosse().pickShooter(dude);
        }
    }

    actOnLeaderPosse(action: PosseAction, exception?: PosseAction) {
        if(this.leaderPosse) {
            this.leaderPosse.actOnPosse(action, exception);
        }
    }

    actOnOpposingPosse(action: PosseAction, exception?: PosseAction) {
        if(this.opposingPosse) {
            this.opposingPosse.actOnPosse(action, exception);
        }
    }

    actOnPlayerPosse(player: Player | null | undefined, action: PosseAction, exception?: PosseAction) {
        if(!player) {
            return;
        }
        if(player.equals(this.leaderPlayer)) {
            this.actOnLeaderPosse(action, exception);
        } else if(player.equals(this.opposingPlayer)) {
            this.actOnOpposingPosse(action, exception);
        }
    }

    actOnAllParticipants(action: PosseAction) {
        this.actOnLeaderPosse(action);
        this.actOnOpposingPosse(action);
    }

    isBreakinAndEnterin(dude: DudeCard, locationCard?: DrawCard | TownsquareCard) {
        if(this.checkEndCondition() || this.shootoutLocation.isTownSquare()) {
            return false;
        }
        const location = this.shootoutLocation;
        const shootoutLocCard = locationCard || ('locationCard' in location ? location.locationCard : undefined);
        if(shootoutLocCard && (shootoutLocCard.getType() === 'outfit' || shootoutLocCard.hasKeyword('private'))) {
            return !dude.options.contains('doesNotGetBountyOnJoin') && !shootoutLocCard.owner.equals(dude.controller);
        }
        return false;
    }

    breakinAndEnterin() {
        if(this.checkEndCondition() || this.shootoutLocation.isTownSquare()) {
            return;
        }
        const location = this.shootoutLocation;
        if(!('locationCard' in location)) {
            throw new TypeError('Breaking and entering requires its location card');
        }
        const locationCard = location.locationCard;
        if(!locationCard.owner.equals(this.leaderPlayer)) {
            this.actOnLeaderPosse(dude => this.game.resolveGameAction(GameActions.addBounty({
                card: dude,
                reason: BountyType.breaking
            }), { game: this.game, card: dude }),
            dude => !this.isBreakinAndEnterin(dude, locationCard));
        } else {
            this.actOnOpposingPosse(dude => this.game.resolveGameAction(GameActions.addBounty({
                card: dude,
                reason: BountyType.breaking
            }), { game: this.game, card: dude }),
            dude => !this.isBreakinAndEnterin(dude, locationCard));
        }
    }

    draw() {
        this.queueStep(new DrawHandPrompt(this.game, [this.getLeaderDrawCount(), this.getOpposingDrawCount()]));
    }

    resolutionPlays() {
        this.queueStep(new PlayWindow(this.game, 'shootout resolution', 'Make Resolution plays'));
    }

    determineWinner() {
        this.shootoutLoseWinOrder = [];
        const opposingRank = this.requireOpponent().getTotalRank();
        const leaderRank = this.requireLeader().getTotalRank();
        this.winner = this.opposingPlayer;
        this.loser = this.leaderPlayer;
        if(leaderRank === opposingRank) {
            const tiebreakResult: ShootoutTiebreak = this.game.resolveTiebreaker(this.requireLeader(), this.requireOpponent());
            this.requireLeader().modifyCasualties(1);
            this.requireOpponent().modifyCasualties(1);
            if(tiebreakResult.decision === 'exact tie') {
                this.game.addMessage('Shootout ended in an exact tie, there is no winner or loser.');
                this.shootoutLoseWinOrder = [this.requireLeader().name, this.requireOpponent().name];
                this.winner = null;
                this.loser = null;
                return;
            }
            this.winner = tiebreakResult.winner;
            this.loser = tiebreakResult.loser;
            this.game.addMessage('Shootout ended in a tie, but {0} wins on {1}.', this.winner, tiebreakResult.decision);
        } else {
            if(leaderRank > opposingRank) {
                this.winner = this.leaderPlayer;
                this.loser = this.opposingPlayer;
            }
            this.requireLoser().modifyCasualties(Math.abs(leaderRank - opposingRank));
            this.game.addMessage('{0} is the winner of this shootout by {1} ranks.', this.winner, Math.abs(leaderRank - opposingRank));
        }
        this.requireLoser().modifyCasualties(this.loserCasualtiesMod);
        this.shootoutLoseWinOrder = [this.requireLoser().name, this.requireWinner().name];
    }

    casualtiesAndRunOrGun() {
        this.raiseShootoutEvent('onShootoutCasualtiesStepStarted', { shootoutRound: this.round });
        this.queueStep(new TakeYerLumpsPrompt(this.game, this.shootoutLoseWinOrder));
        this.queueStep(new RunOrGunPrompt(this.game, this.shootoutLoseWinOrder));
    }

    chamberAnotherRound() {
        this.queueStep(new SimpleStep(this.game, () => this.game.discardDrawHands()));
        this.raiseShootoutEvent('onShootoutRoundFinished');
        this.queueStep(new SimpleStep(this.game, () => {
            if(!this.checkEndCondition()) {
                this.game.addAlert('info', 'Both players Chamber another round and go to next round of shootout.');
                this.queueStep(new SimpleStep(this.game, () => this.beginShootoutRound()));
            } else {
                this.endShootout(false);
            }
        }));
    }

    recordJobStatus() {
        if(!this.isJob()) {
            return;
        }
        if(!this.opposingPosse || this.opposingPosse.isEmpty()) {
            this.jobSuccessful = true;
        }
        if(!this.leaderPosse || this.leaderPosse.isEmpty()) {
            this.jobSuccessful = false;
        }
    }

    allowGameAction(actionType: string, context?: object) {
        const currentAbilityContext = context || this.game.currentAbilityContext;
        return !this.abilityRestrictions.some(restriction => restriction.isMatch(actionType, currentAbilityContext, this.controller));
    }

    addAbilityRestriction(restrictions: ShootoutRestriction | ShootoutRestriction[]) {
        const restrArray = Array.isArray(restrictions) ? restrictions : [restrictions];
        restrArray.forEach(r => this.abilityRestrictions.push(r));
    }

    removeAbilityRestriction(restrictions: ShootoutRestriction | ShootoutRestriction[]) {
        const restrArray = Array.isArray(restrictions) ? restrictions : [restrictions];
        this.abilityRestrictions = this.abilityRestrictions.filter(r => !restrArray.includes(r));
    }

    private raiseShootoutEvent<Name extends keyof ShootoutEvents>(name: Name,
        ...args: ShootoutEvents[NoInfer<Name>] extends undefined ? [] :
            [properties: ShootoutEvents[NoInfer<Name>], handler?: (event: ShootoutEvents[NoInfer<Name>]) => unknown]) {
        // The public tuple above correlates event names and payloads; this adapter forwards the same tuple.
        return Reflect.apply(this.game.raiseEvent, this.game, [name, ...args]) as import('../types/events.js').EventNode;
    }

    private requireAutomaton() {
        if(!this.game.automaton) {
            throw new TypeError('Solo opposition requires an automaton');
        }
        return this.game.automaton;
    }

    private getLocationTitle() {
        const location = this.shootoutLocation;
        return 'title' in location ? location.title : undefined;
    }

    private requireWinner(): Player {
        if(!this.winner) {
            throw new TypeError('A decided shootout requires its winner');
        }
        return this.winner;
    }

    private requireLoser(): Player {
        if(!this.loser) {
            throw new TypeError('A decided shootout requires its loser');
        }
        return this.loser;
    }

    private requireLeader(): Player {
        const player = this.leaderPlayer;
        if(!player) {
            throw new TypeError('A shootout requires its leader player');
        }
        return player;
    }

    private requireOpponent(): Player {
        const player = this.opposingPlayer;
        if(!player) {
            throw new TypeError('An opposed shootout requires its opposing player');
        }
        return player;
    }

    requireOpposingPosse() {
        if(!this.opposingPosse) {
            throw new TypeError('An opposed shootout requires its opposing posse');
        }
        return this.opposingPosse;
    }

    private requireJob() {
        if(!this.options.jobAbility) {
            throw new TypeError('A job requires its ability');
        }
        return this.options.jobAbility;
    }

    private requireMarkControllerName() {
        const controller = this.mark.controller;
        if(!('name' in controller) || typeof controller.name !== 'string') {
            throw new TypeError('A callout requires a mark player');
        }
        return controller.name;
    }

    private requirePlayerOrder() {
        const order = this.leaderOpponentOrder;
        if(order && !order.every((name): name is string => typeof name === 'string')) {
            throw new TypeError('Picking shooters requires both player names');
        }
        return order;
    }

    getGameElementType(): 'shootout' {
        return 'shootout';
    }

    getState() {
        const playerStats = this.game.getPlayers().map(player => {
            const posse = this.getPosseByPlayer(player);
            return {
                player: player.name,
                shooter: (posse && posse.shooter) ? posse.shooter.title : null,
                studBonus: posse ? posse.getStudBonus() : 0,
                drawBonus: posse ? posse.getDrawBonus() : 0,
                handRank: player.getTotalRank(),
                baseHandRank: player.getHandRank()?.rank,
                casualties: player.casualties,
                cheatinResNum: player.getOpponent().isCheatin() ? Number(player.maxAllowedCheatin) - Number(player.numCheatinPlayed) : 0
            };
        });
        const effects = this.game.effectEngine.getAppliedEffectsOnTarget(this)
            .filter(effect => effect.effect && effect.effect.title).map(effect => effect.getSummary());

        return {
            classType: 'shootout',
            effects: effects,
            round: this.round,
            playerStats
        };
    }
}

export = Shootout;
