import type {CardLocation} from './types/gameActions.js';
import type Player = require('./player.js');
import type DudeCard = require('./dudecard.js');
import type Spectator = require('./spectator.js');
import type AnonymousSpectator = require('./anonymousspectator.js');
import type {EngineCardData, NumericStat, AttachmentHost} from './types/physicalCards.js';
import type {CardCondition, CardPredicate} from './types/selectors.js';
import type {EffectContext, EffectTarget, EffectProperties} from './types/effects.js';
type Viewer = Player | Spectator | AnonymousSpectator;
type AttachmentContext = {player: Player};
type WhileAttachedProperties<Target extends EffectTarget = DrawCard> = Omit<EffectProperties<Target, BaseCard, BaseCard['game']>, 'duration' | 'match' | 'condition'> & {
    condition?: () => unknown;
    match?: (card: Target, context: EffectContext<BaseCard, BaseCard['game']>) => unknown;
    recalculateWhen?: string[];
};
interface AttachmentLimit {keyword: string; limit: number}
type CardFlag = boolean | null | undefined;
import BaseCard = require('./basecard.js');
import CardMatcher = require('./CardMatcher.js');
import Constants = require('./Constants/index.js');
const {ShootoutStatuses} = Constants;
import PhaseNames = require('./Constants/PhaseNames.js');
import PlayingTypes = require('./Constants/PlayingTypes.js');
import NullCard = require('./nullcard.js');
import StandardActions = require('./PlayActions/StandardActions.js');
import ReferenceConditionalSetProperty = require('./PropertyTypes/ReferenceConditionalSetProperty.js');

const LocationsWithEventHandling = ['play area', 'legend'];

// Some subclasses provide this method; callers check its presence. An optional
// interface method preserves that contract without installing a base property
// or changing the subclass prototype method into an instance field.
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- Optional subclass capability, never assumed initialized.
interface DrawCard {wasTraded?(): boolean}

function isActingPlayer(player: Viewer): player is Player {
    return !player.isSpectator();
}
// eslint-disable-next-line @typescript-eslint/no-unsafe-declaration-merging -- See the optional subclass capability above.
class DrawCard extends BaseCard {
    declare selected?: boolean;
    attachments: DrawCard[];
    booted: boolean;
    minCost: number;
    difficultyMod: number;
    currentControl: number;
    currentUpkeep: NumericStat;
    permanentControl: number;
    permanentUpkeep: number;
    shootoutStatus: typeof ShootoutStatuses[keyof typeof ShootoutStatuses];
    controlDeterminator: string | undefined;
    declare isBeingRemoved?: boolean;
    attachmentLimits: AttachmentLimit[];
    actionPlacementLocation: import('./types/gameActions.js').CardLocation | null;
    declare entersPlayBooted?: boolean;
    declare traded?: boolean;
    options: ReferenceConditionalSetProperty<unknown, CardFlag>;
    declare starting?: boolean;
    declare parent?: AttachmentHost | null;
    declare attachmentRestrictions?: CardPredicate<AttachmentHost, AttachmentContext>[];
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);

        this.attachments = [];

        this.booted = false;
        this.minCost = 0;
        this.difficultyMod = 0;
        this.currentControl = this.cardData.control || 0;
        this.currentUpkeep = this.cardData.upkeep;
        this.permanentControl = 0;
        this.permanentUpkeep = 0;
        this.shootoutStatus = ShootoutStatuses.None;
        if(!this.hasKeyword('rowdy')) {
            this.controlDeterminator = 'influence:deed';
        } else {
            this.controlDeterminator = 'bullets';
        }

        if(cardData.starting) {
            this.starting = true;
        }
        this.attachmentLimits = []; // other than base ones for weapon, horse and attire

        this.actionPlacementLocation = 'discard pile';
        this.options = new ReferenceConditionalSetProperty();
    }

    get controller() {
        if(this.parent instanceof DrawCard) {
            this.controller = this.parent.controller;
        }
        return this.controllingPlayer;
    }

    set controller(controller: Player) {
        this.controllingPlayer = controller;
    }

    get gamelocation() {
        const tempLocation = super.gamelocation;

        if(this.getType() === 'goods' || this.getType() === 'spell' || this.getType() === 'action') {
            return this.parent ? this.parent.gamelocation : '';
        }

        return tempLocation;
    }

    set gamelocation(gamelocation: string) {
        super.gamelocation = gamelocation;
    }

    get difficulty() {
        const finalDifficulty = Number(this.keywords.getDifficulty()) + this.difficultyMod;
        return finalDifficulty < 1 ? 1 : finalDifficulty;
    }

    get control() {
        return this.currentControl;
    }

    set control(amount: number) {
        if(amount < 0) {
            this.currentControl = 0;
        } else {
            this.currentControl = amount;
        }
    }

    get upkeep() {
        if(Number(this.currentUpkeep) < 0) {
            return 0;
        }
        return this.currentUpkeep;
    }

    set upkeep(amount: NumericStat) {
        this.currentUpkeep = amount;
    }

    get locationCard(): DrawCard | import('./townsquarecard.js') | import('./nullcard.js') {
        if(this.isNotPlanted()) {
            return new NullCard();
        }
        return super.locationCard;
    }

    modifyControl(amount: number, applying = true, fromEffect = false) {
        this.currentControl += amount;
        if(!fromEffect) {
            this.permanentControl += amount;
        }

        const params = {
            card: this,
            amount: amount,
            applying: applying
        };
        this.game.raiseEvent('onCardControlChanged', params);
    }

    modifyUpkeep(amount: number, applying = true, fromEffect = false) {
        this.currentUpkeep = Number(this.currentUpkeep) + amount;
        if(!fromEffect) {
            this.permanentUpkeep += amount;
        }

        const params = {
            card: this,
            amount: amount,
            applying: applying
        };
        this.game.raiseEvent('onCardUpkeepChanged', params);
    }

    removeAllControl() {
        this.currentControl -= this.permanentControl;
        this.permanentControl = 0;
        this.game.effectEngine.getAllEffectsOnCard(this, effect =>
            effect.gameAction === 'increaseControl' || effect.gameAction === 'decreaseControl').forEach(effect => effect.cancel());
        this.control = 0;
    }

    createSnapshot(): DrawCard;
    createSnapshot<Clone extends DrawCard>(clone: Clone, cloneBaseAttributes?: boolean): Clone;
    createSnapshot(clone?: DrawCard, cloneBaseAttributes = true): DrawCard {
        if(!clone) {
            clone = new DrawCard(this.owner, this.cardData);
        }
        clone = super.createSnapshot(clone, cloneBaseAttributes);
        clone.attachments = this.attachments.map(attachment => attachment.createSnapshot());
        clone.booted = this.booted;
        clone.parent = this.parent;
        clone.options = this.options;
        clone.shootoutStatus = this.shootoutStatus;

        return clone;
    }

    getMenu(player: Viewer) {
        let menu = super.getMenu(player);
        if(!menu) {
            menu = [];
        }
        const discardItem = { method: 'discard', text: 'Discard' };

        switch(this.location) {
            case 'draw hand':
                return menu.concat(discardItem);
            case 'hand':
                if(this.getType() === 'action') {
                    return menu.concat(discardItem);
                }
                if(this.game.currentPhase === PhaseNames.HighNoon) {
                    menu = menu.concat({ method: 'playCard', text: 'Shoppin\' play', arg: 'shoppin' });
                }
                if(this.abilities.playActions.length > 0) {
                    const isEnabled = this.abilities.playActions.some(playAction => playAction.meetsRequirements(playAction.createContext(this.requireActingPlayer(player))));
                    menu = menu.concat({ method: 'playCard', text: 'Play action', arg: 'play', disabled: !isEnabled });
                }
                return menu.concat(discardItem);
            default:
                return menu;
        }
    }

    private requireActingPlayer(player: Viewer): Player {
        if(!isActingPlayer(player)) {
            throw new TypeError('A play action requires a player');
        }
        return player;
    }

    discard(player: Player) {
        player.discardCard(this);
    }

    playCard(player: Player, arg: typeof PlayingTypes[keyof typeof PlayingTypes]) {
        player.playCard(this, arg);
    }

    hasPrintedCost() {
        return !this.facedown && this.cardData.cost !== '-';
    }

    getPrintedCost() {
        return this.getPrintedNumberFor(this.cardData.cost);
    }

    getCost() {
        return this.getPrintedCost();
    }

    getMinCost() {
        return this.minCost;
    }

    moveTo(targetLocation: CardLocation, raiseEvents = true, parent?: AttachmentHost | null) {
        const originalLocation = this.location;
        const originalParent = this.parent;

        if(originalParent && originalParent !== parent) {
            originalParent.removeAttachment(this);
        }

        if(originalLocation !== targetLocation) {
            // Clear any tokens on the card unless it is transitioning position
            // within the same area e.g. moving an attachment from one card
            // to another, or a card transferring control between players.
            this.clearTokens();
        }

        this.location = targetLocation;
        this.parent = parent;

        if(LocationsWithEventHandling.includes(targetLocation) && !LocationsWithEventHandling.some(location => location === originalLocation)) {
            this.events.registerRuntime(this.eventsForRegistration);
        } else if(LocationsWithEventHandling.some(location => location === originalLocation) && !LocationsWithEventHandling.includes(targetLocation)) {
            this.events.unregisterAll();
        }

        for(const action of this.abilities.actions) {
            if(action.isEventListeningLocation(targetLocation) && !action.isEventListeningLocation(originalLocation)) {
                action.registerEvents();
            } else if(action.isEventListeningLocation(originalLocation) && !action.isEventListeningLocation(targetLocation)) {
                action.unregisterEvents();
            }
        }
        for(const reaction of this.abilities.reactions) {
            if(reaction.isEventListeningLocation(targetLocation) && !reaction.isEventListeningLocation(originalLocation)) {
                reaction.registerEvents();
            } else if(reaction.isEventListeningLocation(originalLocation) && !reaction.isEventListeningLocation(targetLocation)) {
                reaction.unregisterEvents();
                this.game.clearAbilityResolution(reaction);
            }
        }

        if(targetLocation !== 'play area') {
            this.facedown = false;
        }

        if((originalLocation !== targetLocation || originalParent !== parent) && raiseEvents) {
            this.game.raiseEvent('onCardMoved', { card: this, originalLocation: originalLocation, newLocation: targetLocation, parentChanged: originalParent !== parent });
        }
    }

    /**
     * Defines restrictions on what cards this attachment can be placed on.
     */
    attachmentRestriction(...restrictions: CardCondition<AttachmentHost, AttachmentContext>[]) {
        this.attachmentRestrictions = restrictions.map(restriction => {
            if(typeof(restriction) === 'function') {
                return restriction;
            }

            return CardMatcher.createAttachmentMatcher(restriction);
        });
    }

    /**
     * Applies an effect with the specified properties while the current card is
     * attached to another card. By default the effect will target the parent
     * card, but you can provide a match function to narrow down whether the
     * effect is applied (for cases where the effect only applies to specific
     * cards).
     */
    whileAttached<Target extends EffectTarget = DrawCard>(properties: WhileAttachedProperties<Target>) {
        this.persistentEffect<Target>({
            includeTownSquare: this.isTotem(),
            condition: () => !!this.parent && (!this.isTotem() || !this.isNotPlanted()) && (!properties.condition || properties.condition()),
            match: (card, context) => {
                if(this.isTotem()) {
                    if(card.uuid !== this.gamelocation) {
                        return false;
                    }
                } else if(card.uuid !== this.requireParent().uuid) {
                    return false;
                }
                return !properties.match || properties.match(card, context);
            },
            targetController: 'any',
            effect: properties.effect,
            recalculateWhen: properties.recalculateWhen,
            fromTrait: properties.fromTrait === undefined ? true : properties.fromTrait
        });
    }

    private requireParent(): AttachmentHost {
        if(!this.parent) {
            throw new TypeError('An attachment requires a parent');
        }
        return this.parent;
    }

    clearBlank(type: string) {
        super.clearBlank(type);
        // Restore persistent restrictions in onCardBlankToggled before checking attachments.
        this.game.queueSimpleStep(() => {
            this.attachments.forEach(attachment => {
                if(!attachment.canAttach(this.controller, this)) {
                    this.controller.discardCard(attachment);
                }
            });
        });
    }

    /**
     * Checks whether the passed card meets the attachment restrictions (e.g.
     * Opponent cards only, etc) for this card.
     */
    canAttach(player: Player, card: AttachmentHost | null | undefined, playingType?: typeof PlayingTypes[keyof typeof PlayingTypes], _ignoreTotemPlantingRequirements = false): CardFlag | DrawCard {
        if(!card || card.cannotAttachCards(this)) {
            return false;
        }

        if(this.getType() !== 'goods' && this.getType() !== 'spell' && this.getType() !== 'action') {
            return false;
        }
        if(this.getType() === 'action' && !this.hasKeyword('condition') && !this.hasKeyword('technique')) {
            return false;
        }
        if(card.getType() !== 'dude' && card.getType() !== 'outfit' && card.getType() !== 'deed' && !(card.getType() === 'townsquare' && this.isTotem())) {
            return false;
        }

        // Do not check attachment restrictions if this is Improvement goods type. That is because the
        // restriction is checked only at the time it is being attached.
        if(this.isImprovement() && playingType === PlayingTypes.ValidityCheck) {
            return true;
        }

        const context = { player: player };

        return !this.attachmentRestrictions || (this.isTotem() && card.canAttachTotems(this)) ||
            this.attachmentRestrictions.some(restriction => restriction(card, context));
    }

    hasAttachmentForTrading(condition: (card: DrawCard) => unknown = () => true) {
        return this.hasAttachment(condition, true);
    }

    hasAttachment(condition: (card: DrawCard) => unknown = () => true, forTrading = false) {
        if(this.attachments.length === 0) {
            return false;
        }
        const attsFitCondition = this.attachments.filter(attachment => condition(attachment));
        if(attsFitCondition.length === 0) {
            return false;
        }
        if(!forTrading) {
            return true;
        }

        const tradingAttachments = attsFitCondition.filter(attachment => attachment.getType() === 'goods' && !this.hasBeenTraded(attachment) && !attachment.cannotBeTraded());
        return tradingAttachments.length > 0;
    }

    getAttachmentsByKeywords(keywords: string | string[]) {
        if(!this.attachments) {
            return [];
        }
        let searchKeywords = keywords;
        if(!Array.isArray(keywords)) {
            searchKeywords = [keywords];
        }
        return this.attachments.filter(attachment => {
            for(const keyword of searchKeywords) {
                if(!attachment.hasKeyword(keyword)) {
                    return false;
                }
            }
            return true;
        });
    }

    hasAttachmentWithKeywords(keywords: string | string[]) {
        return this.getAttachmentsByKeywords(keywords).length > 0;
    }

    protected hasBeenTraded(attachment: DrawCard): boolean {
        if(!attachment.wasTraded) {
            throw new TypeError('Trading goods require trade status');
        }
        return attachment.wasTraded();
    }

    removeAttachment(attachment: DrawCard | null | undefined) {
        if(!attachment || !this.attachments.includes(attachment)) {
            return;
        }

        this.attachments = this.attachments.filter(a => a !== attachment);
        attachment.parent = undefined;
    }

    addAttachmentLimit(limitToAdd: AttachmentLimit) {
        const existingLimit = this.attachmentLimits.find(attLimit => attLimit.keyword === limitToAdd.keyword);
        if(!existingLimit) {
            this.attachmentLimits.push(limitToAdd);
        } else {
            existingLimit.limit = limitToAdd.limit;
        }
    }

    removeAttachmentLimit(limitToRemove: AttachmentLimit) {
        this.attachmentLimits = this.attachmentLimits.filter(attLimit => attLimit.keyword !== limitToRemove.keyword);
    }

    getPlayActions(type?: string): ReturnType<BaseCard['getPlayActions']> {
        if(type === 'shoppin') {
            return [StandardActions.shoppin(this)];
        }
        return [...this.abilities.playActions, ...this.abilities.actions.filter(action => !action.allowMenu())];
    }

    hasAbilityForType(abilityType: string, checkAttached = true) {
        if(this.abilities.actions.some(action => typeof action.playType === 'string' ? action.playType.includes(abilityType) : action.playType.some(type => type === abilityType))) {
            return true;
        }
        if(!checkAttached) {
            return false;
        }
        return this.attachments.some(att => att.abilities.actions.some(action =>
            action.playType.includes('shootout') || action.playType.includes('resolution')));
    }

    leavesPlay() {
        this.booted = false;
        if(this.attachments.length) {
            this.owner.discardCards(this.attachments, () => true, { isCardEffect: false });
        }
        if(this.parent) {
            this.parent.removeAttachment(this);
        }
        if(this.getType() === 'deed') {
            this.owner.removeDeedFromPlay(this, (dude: DudeCard) => dude.sendHome({ needToBoot: true }));
        }
        this.control = this.currentControl - this.permanentControl;
        this.permanentControl = 0;
        this.upkeep = Number(this.currentUpkeep) - this.permanentUpkeep;
        this.permanentUpkeep = 0;
        super.leavesPlay();
    }

    isAtHome() {
        if(this.location !== 'play area') {
            return false;
        }
        return this.game.isHome(this.gamelocation, this.controller);
    }

    /**
     * Checks if card is at a deed, or specific type of deed depending on the
     * parameter.
     *
     * @param {Object} deedType - type of deed that should be checked.\
     * `any` (default) - Check if the card is at deed of any type.\
     * `in-town` - check if the card is at in-town deed.\
     * `out-town` - check if the card is at out of town deed.\
     * @return {Boolean} - returns true if card is at specified type of deed,
     * false otherwise.
     */
    isAtDeed(deedType = 'any') {
        if(this.location !== 'play area') {
            return false;
        }
        const thisLocationCard = this.locationCard;
        if(!thisLocationCard || thisLocationCard.getType() !== 'deed') {
            return false;
        }
        if(deedType === 'in-town') {
            return !thisLocationCard.isOutOfTown();
        }
        if(deedType === 'out-town') {
            return thisLocationCard.isOutOfTown();
        }
        return true;
    }

    isGadget() {
        return this.hasKeyword('Gadget');
    }

    isImprovement() {
        return this.hasKeyword('Improvement');
    }

    isOutOfTown() {
        return this.hasKeyword('Out of Town');
    }

    doesNotReturnAfterJob() {
        return this.options.contains('doesNotReturnAfterJob');
    }

    doesNotProvideBulletRatings() {
        return this.options.contains('doesNotProvideBulletRatings');
    }

    doesNotHaveToBeInvented() {
        return this.options.contains('doesNotHaveToBeInvented');
    }

    isSelectedAsFirstCasualty() {
        return this.options.contains('isSelectedAsFirstCasualty', this);
    }

    isNotPlanted() {
        return this.options.contains('isNotPlanted', this);
    }

    calloutCannotBeRefused(opponentDude: DudeCard) {
        return this.options.contains('calloutCannotBeRefused', opponentDude);
    }

    cannotRefuseCallout(opponentDude: DudeCard) {
        return this.options.contains('cannotRefuseCallout', opponentDude);
    }

    cannotBePickedAsShooter() {
        return this.options.contains('cannotBePickedAsShooter', this);
    }

    cannotInventGadgets() {
        return this.options.contains('cannotInventGadgets', this);
    }

    cannotBeChosenAsCasualty() {
        return this.options.contains('cannotBeChosenAsCasualty', this);
    }

    cannotBeTraded() {
        return this.options.contains('cannotBeTraded', this);
    }

    cannotFlee() {
        return this.options.contains('cannotFlee');
    }

    cannotJoinPosse(posse: unknown) {
        return this.options.contains('cannotJoinPosse', posse);
    }

    cannotMakeCallout(targetDude: DudeCard) {
        return this.options.contains('cannotMakeCallout', targetDude);
    }

    cannotAttachCards(attachment: DrawCard) {
        return this.options.contains('cannotAttachCards', attachment);
    }

    canRefuseWithoutGoingHomeBooted() {
        return this.options.contains('canRefuseWithoutGoingHomeBooted');
    }

    canUseControllerAbilities(player: Player) {
        return this.options.contains('canUseControllerAbilities', player);
    }

    canBeInventedWithoutBooting() {
        return this.options.contains('canBeInventedWithoutBooting');
    }

    canAttachTotems(totem: DrawCard) {
        return this.options.contains('canAttachTotems', totem);
    }

    canBeAced(context?: unknown) {
        return this.allowGameAction('ace', context);
    }

    canBeDiscarded(context?: unknown) {
        return this.allowGameAction('discard', context);
    }

    canBeBooted(context?: unknown) {
        return this.allowGameAction('boot', context);
    }

    canBeUnbooted(context?: unknown) {
        return this.allowGameAction('unboot', context);
    }

    canBeCalledOut(context?: unknown) {
        return this.allowGameAction('callout', context);
    }

    getSummary(activePlayer: Viewer): ReturnType<BaseCard['getSummary']> & {attached: boolean; attachments: ReturnType<DrawCard['getSummary']>[]; booted: boolean; control: number; shootoutStatus: typeof ShootoutStatuses[keyof typeof ShootoutStatuses]} {
        const baseSummary = super.getSummary(activePlayer);

        const publicSummary = {
            attached: !!this.parent,
            attachments: this.attachments.map(attachment => {
                return attachment.getSummary(activePlayer);
            }),
            booted: this.booted,
            control: this.control,
            shootoutStatus: this.shootoutStatus
        };

        if(baseSummary.facedown) {
            return Object.assign(baseSummary, publicSummary);
        }

        return Object.assign(baseSummary, publicSummary, {});
    }
}

export = DrawCard;

