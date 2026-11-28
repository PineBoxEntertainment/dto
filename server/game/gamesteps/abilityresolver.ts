import BaseStep = require('./basestep.js');
import Event = require('../event');
import GamePipeline = require('../gamepipeline.js');
import SimpleStep = require('./simplestep.js');
import AbilityMessage = require('../AbilityMessage.js');

import type { ResolverCard, ResolverPlayer, ResolverContext, ResolverAbility, ResolverGame,
    AbilityCancelReason, CostResolution, ResolutionEvents } from '../types/resolution.js';
import type { NamedSelection, TargetSelection } from '../types/abilities.js';
import type { QueuedStep, PromptMethod, PromptId } from '../types/pipeline.js';

class AbilityResolver<Card extends ResolverCard<Card> = ResolverCard,
    Player extends ResolverPlayer<Card> = ResolverPlayer<Card>, Choices extends object = Record<string, Card>,
    Context extends ResolverContext<Card, Player, Choices> = ResolverContext<Card, Player, Choices>,
    Ability extends ResolverAbility<Context, Card, Player, Choices> = ResolverAbility<Context, Card, Player, Choices>,
    Game extends ResolverGame<Card, Player, Context, Ability, Choices> = ResolverGame<Card, Player, Context, Ability, Choices>, MenuArg = unknown>
    extends BaseStep<Game, Player, Card, MenuArg> {
    ability: Ability;
    context: Context;
    pipeline: GamePipeline<Player, Card, MenuArg>;
    cancelled?: boolean;
    cancelReason?: AbilityCancelReason;
    canPayResults?: CostResolution[];
    playerResult?: TargetSelection<Player, Player>;
    targetResults?: TargetSelection<Choices[keyof Choices], Player, keyof Choices & string>[];
    constructor(game: Game, ability: Ability, context: Context) {
        super(game);

        this.ability = ability;
        this.context = context;
        this.pipeline = new GamePipeline<Player, Card, MenuArg>();
        this.pipeline.initialise([
            new SimpleStep(game, () => this.raiseOnAbilityResolutionStartedEvent()),
            new SimpleStep(game, () => this.createSnapshot()),
            new SimpleStep(game, () => this.updatePlayTypeCause()),
            new SimpleStep(game, () => this.game.pushAbilityContext(this.context)),
            new SimpleStep(game, () => {
                this.context.resolutionStage = 'target';
            }),
            new SimpleStep(game, () => this.checkifCondition()),
            new SimpleStep(game, () => this.choosePlayer()),
            new SimpleStep(game, () => this.waitForChoosePlayerResolution()),
            new SimpleStep(game, () => this.raiseOnAbilityTargetsResolutionEvent()),
            new SimpleStep(game, () => this.resolveTargets()),
            new SimpleStep(game, () => this.waitForTargetResolution()),
            new SimpleStep(game, () => {
                this.context.resolutionStage = 'cost';
            }),
            new SimpleStep(game, () => this.resolveCosts()),
            new SimpleStep(game, () => this.waitForCostResolution()),
            new SimpleStep(game, () => this.payCosts()),
            new SimpleStep(game, () => {
                this.context.resolutionStage = 'effect';
            }),
            new SimpleStep(game, () => this.markActionAsTaken()),
            new SimpleStep(game, () => this.executeHandler()),
            new SimpleStep(game, () => this.postResolveAbilityUpdates()),
            new SimpleStep(game, () => this.raiseOnAbilityResolvedEvent()),
            new SimpleStep(game, () => this.game.raiseEvent('onAbilityResolutionFinished', { ability: this.ability, context: this.context })),
            new SimpleStep(game, () => this.cleanupAfterAbilityResolved()),
            new SimpleStep(game, () => this.game.attachmentValidityCheck.enforceValidity()),
            new SimpleStep(game, () => this.game.checkWinCondition())
        ]);
    }

    raiseOnAbilityResolutionStartedEvent() {
        this.game.raiseEvent('onAbilityResolutionStarted', {
            ability: this.ability,
            context: this.context
        }, event => {
            this.cancelled = !!event.ability.cancelled;
            this.cancelReason = event.ability.cancelReason;
        });
    }

    queueStep(step: QueuedStep<Player, Card, MenuArg>): void {
        this.pipeline.queueStep(step);
    }

    isComplete() {
        return this.pipeline.length === 0;
    }

    onCardClicked(player: Player, card: Card): boolean {
        return this.pipeline.handleCardClicked(player, card);
    }

    onMenuCommand(player: Player, arg: MenuArg, method?: PromptMethod, promptId?: PromptId): boolean {
        return this.pipeline.handleMenuCommand(player, arg, method, promptId);
    }

    cancelStep() {
        this.cancelled = true;
        this.pipeline.cancelStep();
    }

    continue() {
        try {
            return this.pipeline.continue();
        } catch(e) {
            this.game.reportError(e);

            const currentAbilityContext = this.game.currentAbilityContext;
            if(currentAbilityContext === this.context) {
                this.game.popAbilityContext();
            }

            return true;
        }
    }

    updatePlayTypeCause() {
        this.context.causedByPlayType = this.ability.playTypePlayed();
    }

    createSnapshot() {
        if(this.context.source && (new Set<string | undefined>(['goods', 'spell', 'dude', 'action', 'deed'])).has(this.context.source.getType())) {
            // Retain the concrete source method's return type across the generic constraint.
            this.context.cardStateWhenInitiated = this.context.source.createSnapshot() as ReturnType<Card['createSnapshot']>;
        }
    }

    markActionAsTaken() {
        if((this.cancelled && this.cancelReason !== 'ifCondition' && this.cancelReason !== 'abilityCancel') ||
            this.ability.options.doNotMarkActionAsTaken) {
            return;
        }
        if(this.ability.isAction()) {
            this.game.markActionAsTaken(this.context);
        }
    }

    resolveCosts() {
        if(this.cancelled && this.cancelReason !== 'ifCondition') {
            return;
        }

        this.canPayResults = this.ability.resolveCosts(this.context);
    }

    waitForCostResolution() {
        if(this.cancelled && this.cancelReason !== 'ifCondition') {
            return;
        }

        const results = this.canPayResults;
        if(!results) {
            throw new TypeError('Cost resolution must start before waiting for its results');
        }
        this.cancelled = this.cancelled || results.some(result => result.resolved && !result.value);

        if(!results.every(result => result.resolved)) {
            return false;
        }
    }

    payCosts() {
        if(this.cancelled && this.cancelReason !== 'ifCondition' && this.cancelReason !== 'abilityCancel') {
            return;
        }

        this.ability.payCosts(this.context, this.cancelReason === 'abilityCancel');
    }

    choosePlayer() {
        if(this.cancelled || !this.ability.needsChoosePlayer()) {
            return;
        }

        this.playerResult = this.ability.resolvePlayer(this.context);
    }

    waitForChoosePlayerResolution() {
        if(this.cancelled || !this.playerResult) {
            return;
        }

        if(!this.playerResult.resolved) {
            return false;
        }

        if(this.playerResult.cancelled) {
            this.cancelled = true;
            if(this.ability.abilitySourceType !== 'game') {
                this.game.addAlert('danger', '{0} cancels the resolution of {1} (costs were still paid)', this.context.player, this.context.source);
            }
            return;
        }
    }

    checkifCondition() {
        if(this.cancelled) {
            return;
        }

        if(this.ability.ifCondition && !this.ability.ifCondition(this.context)) {
            this.cancelled = true;
            this.cancelReason = 'ifCondition';
            const formattedCancelMessage = AbilityMessage.create(this.ability.ifFailMessage || '{player} uses {source} but fails to meet requirements');
            formattedCancelMessage.output(this.game, this.context);
            this.ability.usage.increment();
        }
    }

    raiseOnAbilityTargetsResolutionEvent() {
        if(this.cancelled) {
            return;
        }

        this.game.raiseEvent('onAbilityTargetsResolution', { player: this.context.player, source: this.context.source, ability: this.ability });
    }

    resolveTargets() {
        if(this.cancelled) {
            return;
        }

        this.targetResults = this.ability.resolveTargets(this.context);
    }

    waitForTargetResolution() {
        this.cancelled = this.cancelled || !!this.ability.cancelled;
        if(this.cancelled) {
            return;
        }

        const results = this.targetResults;
        if(!results) {
            throw new TypeError('Target resolution must start before waiting for its results');
        }
        const cancelledTargeting = results.some(result => result.cancelled);
        if(cancelledTargeting) {
            this.cancelled = true;
            if(this.ability.abilitySourceType !== 'game') {
                this.game.addAlert('danger', '{0} cancels the resolution of {1} (costs were still paid)', this.context.player, this.context.source);
            }
            return;
        }

        if(!results.every(result => result.resolved)) {
            return false;
        }

        // Target definitions create each result together with its own name and value.
        this.context.targets.setSelections(results as NamedSelection<Choices, Player>[]);

        if(this.context.targets.hasTargets()) {
            this.game.raiseEvent('onTargetsChosen', { ability: this.ability, player: this.context.player, targets: this.context.targets }, () => {
                this.context.targets.updateTargets();
                this.context.target = this.context.targets.defaultTarget;
            });
        }
    }

    executeHandler() {
        if(this.cancelled) {
            return;
        }

        this.ability.outputMessage(this.context);

        // Check to make sure the ability is actually a card ability. For
        // instance, shoppin does not count as initiating a card ability.
        if(this.ability.isCardAbility()) {
            const targets = this.context.targets.getTargets();
            this.game.raiseEvent('onCardAbilityInitiated', { player: this.context.player, source: this.context.source, ability: this.ability, targets: targets }, () => {
                if(this.ability.playTypePlayed() === 'cheatin resolution') {
                    this.context.player.incrementCheatinResPlayed();
                }
                this.ability.executeHandler(this.context);
            });
        } else {
            this.ability.executeHandler(this.context);
        }
    }

    postResolveAbilityUpdates() {
        if(this.context.source && this.context.source.hasKeyword('headline')) {
            if(this.game.shootout) {
                this.game.shootout.headlineUsed = true;
            } else {
                this.game.headlineUsed = true;
            }
        }
    }

    raiseOnAbilityResolvedEvent() {
        // An action card is considered to be played even if it has been
        // cancelled. Raising the event here will allow trait reactions and
        // reactions to fire with the appropriate timing. There are no cards
        // with a reaction to a card being played. If any are ever released,
        // then this event will need to wrap the execution of the entire
        // ability instead.
        if(this.ability.isPlayableActionAbility()) {
            const source = this.context.source;
            if(!source) {
                throw new TypeError('A playable action ability requires a source card');
            }
            if(source.location === 'being played') {
                if(source.isTaoTechnique && source.isTaoTechnique() && !this.ability.cancelled) {
                    if(!this.context.pull || !this.context.ability?.resetKfOptions) {
                        throw new TypeError('A Tao technique requires its pull and technique ability');
                    }
                    this.context.player.handleTaoTechniques(source, this.context.kfDude, this.context.pull.isSuccessful);
                    this.context.ability.resetKfOptions();
                } else {
                    source.owner.moveCard(source, source.actionPlacementLocation);
                }
                source.resetAbilities();
            }

            const event = new Event<ResolutionEvents<Card, Player, Context, Ability, Choices>['onCardPlayed']>('onCardPlayed', {
                player: this.context.player,
                card: source,
                originalLocation: this.context.originalLocation,
                ability: this.ability
            });

            this.game.resolveEvent(event);
        }
        if(this.context.pull && !this.context.pull.doNotHandlePulledCard) {
            const pulledCard = this.context.pull.pulledCard;
            if(!pulledCard) {
                throw new TypeError('A completed pull requires its pulled card');
            }
            pulledCard.owner.handlePulledCard(pulledCard);
        }
        if(this.ability.isCardAbility()) {
            this.game.raiseEvent('onCardAbilityResolved', { ability: this.ability, context: this.context });
        }
    }

    cleanupAfterAbilityResolved() {
        this.ability.cancelled = false;
        this.game.popAbilityContext();
    }
}

export = AbilityResolver;
