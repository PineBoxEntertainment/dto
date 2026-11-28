import type { CardScriptEvent } from './types/gameEvents.js';
import type { HandlerReplacingEvent, ReactionContext, ReactionTitleProperties } from './types/triggeredAbilities.js';
import type Player = require('./player.js');
import type Game = require('./game.js');
import type DrawCard = require('./drawcard.js');
import type DudeCard = require('./dudecard.js');
import type LocationCard = require('./locationcard.js');
import type TownsquareCard = require('./townsquarecard.js');
import type Spectator = require('./spectator.js');
import type AnonymousSpectator = require('./anonymousspectator.js');

import type ShoppinCardAction = require('./PlayActions/ShoppinCardAction.js');
import type TriggeredAbility = require('./triggeredability.js');
import type { EngineCardData } from './types/physicalCards.js';
import type { CardMatchProperties, ActionNames, ActionCombination } from './types/selectors.js';
import type { CardActionProperties } from './types/cardActions.js';
import type { JobProperties } from './types/jobs.js';
import type { SpellProperties } from './types/spells.js';
import type { AbilityTriggerEvent, ReactionProperties } from './types/triggeredAbilities.js';
import type { EffectProperties, EffectTarget, EffectLocation, EffectPhase, ManagedEffect } from './types/effects.js';
import type { AbilityPlayType } from './types/resolution.js';
import type { PromptButton } from './types/prompts.js';
type CardTarget = DrawCard | TownsquareCard;
type PhysicalSource = DrawCard;
type Action = CardAction<CardTarget, Player, Game, string, PhysicalSource>;
type Reaction = TriggeredAbility<CardTarget, Player, AbilityTriggerEvent, Game, string, PhysicalSource>;
type ActionProperties = CardActionProperties<CardTarget, Player, Game, string, PhysicalSource>;
type ReactProperties = ReactionProperties<CardTarget, Player, Game, AbilityTriggerEvent, string, PhysicalSource> & ReactionTitleProperties<ReactionContext<CardTarget, Player, Game, AbilityTriggerEvent, string, PhysicalSource>>;
type TypedReactProperties<Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>>> = ReactionProperties<CardTarget, Player, Game, Event, string, PhysicalSource> & ReactionTitleProperties<TypedReactContext<Event>>;
type TypedReactContext<Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>>> = ReactionContext<CardTarget, Player, Game, Event, string, PhysicalSource>;
type LastingProperties<Target extends EffectTarget = EffectTarget> = Omit<EffectProperties<Target, BaseCard, Game>, 'duration'> & {duration?: EffectProperties['duration']; recalculateWhen?: string[]};
type EffectFactory<Target extends EffectTarget> = (ability: typeof AbilityDsl) => LastingProperties<Target>;
type StoredProperties = Omit<LastingProperties<never>, 'match'> & {match?: EffectTarget | EffectTarget[] | ((target: never, context: import('./types/effects.js').EffectContext<BaseCard, Game>) => unknown)};
type Ability = {playTypePlayed(): AbilityPlayType | undefined};
type MethodName<Context> = {[Name in keyof Context]: Context[Name] extends (...args: never[]) => unknown ? Name : never}[keyof Context] & string;
type RegisteredMethods<Context> = (MethodName<Context> | Record<string, MethodName<Context>>)[];
interface Restriction {isMatch(action: unknown, context: unknown, controller: Player): unknown}
type CardMenuButton = PromptButton<CardTarget> & {triggeringPlayer?: 'any' | 'owner' | 'controller'; menuIcon?: string | null};
type Viewer = Player | Spectator | AnonymousSpectator;
function isPlayer(viewer: Viewer): viewer is Player {
    return !viewer.isSpectator();
}

import AbilityDsl = require('./abilitydsl');
import CardAction = require('./cardaction');
import CardTraitReaction = require('./cardtraitreaction');
import CardBeforeReaction = require('./cardbeforereaction');
import CardMatcher = require('./CardMatcher');
import CardReaction = require('./cardreaction');
import CustomPlayAction = require('./PlayActions/CustomPlayAction');
import EventRegistrar = require('./eventregistrar');
import KeywordsProperty = require('./PropertyTypes/KeywordsProperty');
import JobAction = require('./jobaction');
import NullCard = require('./nullcard');
import CardState = require('./CardState');
import SpellAction = require('./spellaction');
import SpellReaction = require('./spellreaction');
import SpellBeforeReaction = require('./spellbeforereaction');
import CardTraitBeforeReaction = require('./cardtraitbeforereaction');
import TechniqueAction = require('./techniqueaction');
import SpellJobAction = require('./spelljobaction');

class BaseCard extends CardState {
    eventsForRegistration: (string | Record<string, string>)[];
    abilityRestrictions: Restriction[];
    events: EventRegistrar<BaseCard>;
    abilities: {actions: (Action | TechniqueAction)[]; reactions: Reaction[]; persistentEffects: (StoredProperties & {duration: NonNullable<LastingProperties['duration']>})[]; playActions: CustomPlayAction<CardTarget, Player, Game, string, PhysicalSource>[]};
    declare cardTypeSet?: string;
    declare losesAspects?: {contains(name: string): boolean};
    declare traits?: {contains(name: string): boolean};

    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);

        this.eventsForRegistration = [];

        this.abilityRestrictions = [];
        this.events = new EventRegistrar<BaseCard>(this.game, this);

        this.abilities = { actions: [], reactions: [], persistentEffects: [], playActions: [] };
        this.keywords = new KeywordsProperty(this.cardData.keywords || '');
        this.setupCardAbilities(AbilityDsl);
    }

    get controller() {
        return this.controllingPlayer;
    }

    set controller(controller: Player) {
        this.controllingPlayer = controller;
    }

    get locationCard(): DrawCard | TownsquareCard | NullCard {
        const location = this.getGameLocation();
        if(!location) {
            return new NullCard();
        }
        return location.locationCard;
    }

    getSundownInfluence() {
        const clonedGame = this.game.simulateSundown();
        const clonedCard = clonedGame.findCardInPlayByUuid(this.uuid);
        if(!clonedCard) {
            throw new TypeError('Sundown simulation lost its source card');
        }
        return clonedCard.influence;
    }

    equals(card: {uuid?: string} | null | undefined) {
        return card && this.uuid === card.uuid;
    }

    registerEvents<Context extends BaseCard>(this: Context, events: RegisteredMethods<Context>) {
        this.eventsForRegistration = events;
    }

    setupCardAbilities(_ability?: typeof AbilityDsl) {
    }

    /**
     * Define regular card action (`Noon:`, `Shootout:` but not jobs or spells)
     *
     * @param {import('./cardaction').ActionAbilityProperties} properties
     */
    action(this: PhysicalSource, properties: ActionProperties) {
        properties.printed = properties.printed || properties.printed === false ? properties.printed : true;
        const action = new CardAction(this.game, this, properties);
        this.abilities.actions.push(action);
    }

    /**
     * Define job card action (`Noon Job:`)
     *
     * @param {import('./jobaction').JobAbilityProperties} properties
     */
    job(this: PhysicalSource, properties: JobProperties<CardTarget, Player, Game, string, PhysicalSource>) {
        properties.printed = properties.printed || properties.printed === false ? properties.printed : true;
        const job = new JobAction(this.game, this, properties);
        this.abilities.actions.push(job);
    }

    /**
     * Define Spell card action (e.g. `Noon Spirit:`, `Shootout Miracle:`)
     *
     * @param {import('./spellaction').SpellActionAbilityProperties} properties
     */
    spellAction(this: PhysicalSource, properties: ActionProperties & SpellProperties<Parameters<Action['executeHandler']>[0]>) {
        properties.printed = properties.printed || properties.printed === false ? properties.printed : true;
        properties.triggeringPlayer = properties.triggeringPlayer || (this.hasKeyword('totem') ? 'any' : undefined);
        const spell = new SpellAction(this.game, this, properties);
        this.abilities.actions.push(spell);
    }

    /**
     * Define Spell card action that starts a job (e.g. `Noon Job Miracle:`)
     * Some cards start a job but do not have it marked before the colon (e.g. For Such a Time as This, Summoning)
     *
     * @param {import('./spelljobaction').SpellJobActionAbilityProperties} properties
     */
    spellJobAction(this: PhysicalSource, properties: SpellJobAction.Properties<CardTarget, Player, Game, string, PhysicalSource>) {
        properties.printed = properties.printed || properties.printed === false ? properties.printed : true;
        properties.triggeringPlayer = properties.triggeringPlayer || (this.hasKeyword('totem') ? 'any' : undefined);
        const spell = new SpellJobAction(this.game, this, properties);
        this.abilities.actions.push(spell);
    }

    /**
     * Define Technique card action (e.g. `Noon Technique:`, `Shootout Tao Technique:`)
     *
     * @param {import('./techniqueaction').TechniqueAbilityProperties} properties
     */
    techniqueAction(this: PhysicalSource, properties: ConstructorParameters<typeof TechniqueAction>[2]) {
        properties.printed = properties.printed || properties.printed === false ? properties.printed : true;
        const technique = new TechniqueAction(this.game, this, properties);
        this.abilities.actions.push(technique);
    }

    /**
     * Define regular card reaction (`React:` but not spell reactions)
     *
     * @param {import('./cardreaction').ReactionAbilityProperties} properties
     */
    reaction<Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = CardScriptEvent>(this: PhysicalSource, definition: TypedReactProperties<NoInfer<Event>> & {triggerBefore?: boolean}) {
        // Event-name dispatch preserves each definition's payload; only heterogeneous storage erases its schema.
        const properties = definition as unknown as ReactProperties & {triggerBefore?: boolean};
        properties.printed = properties.printed || properties.printed === false ? properties.printed : true;
        let reaction;
        if(properties.triggerBefore) {
            reaction = new CardBeforeReaction(this.game, this, properties);
        } else {
            reaction = new CardReaction(this.game, this, properties);
        }
        this.abilities.reactions.push(reaction);
    }

    /**
     * Define Spell card reaction (e.g. `React Hex:`, `React Miracle:`)
     *
     * @param {import('./spellreaction').SpellReactionAbilityProperties} properties
     */
    spellReaction<Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = CardScriptEvent>(this: PhysicalSource, definition: TypedReactProperties<NoInfer<Event>> & SpellProperties<TypedReactContext<NoInfer<Event>>> & {triggerBefore?: boolean}) {
        const properties = definition as unknown as ReactProperties & SpellProperties<Parameters<Reaction['executeHandler']>[0]> & {triggerBefore?: boolean};
        properties.printed = properties.printed || properties.printed === false ? properties.printed : true;
        let reaction;
        if(properties.triggerBefore) {
            reaction = new SpellBeforeReaction(this.game, this, properties);
        } else {
            reaction = new SpellReaction(this.game, this, properties);
        }
        this.abilities.reactions.push(reaction);
    }

    /**
     * Define card Trait reaction (Trait text on card that reacts on some event)
     *
     * @param {import('./traittriggeredability').TraitAbilityProperties} properties
     */
    traitReaction<Event extends AbilityTriggerEvent & Partial<HandlerReplacingEvent<Event>> = CardScriptEvent>(this: PhysicalSource, definition: TypedReactProperties<NoInfer<Event>> & {triggerBefore?: boolean}) {
        const properties = definition as unknown as ReactProperties & {triggerBefore?: boolean};
        let reaction;
        if(properties.triggerBefore) {
            reaction = new CardTraitBeforeReaction(this.game, this, properties);
        } else {
            reaction = new CardTraitReaction(this.game, this, properties);
        }
        this.abilities.reactions.push(reaction);
    }

    /**
     * Defines a special play action that can occur when the card is outside the
     * play area.
     */
    playAction(this: PhysicalSource, properties: Omit<ActionProperties, 'condition'> & {condition?: (context: Parameters<Action['executeHandler']>[0]) => boolean}) {
        this.abilities.playActions.push(new CustomPlayAction(this.game, this, properties));
    }

    /**
     * Applies an effect that continues as long as the card providing the effect
     * is both in play and not blank.
     */
    persistentEffect<Target extends EffectTarget>(properties: LastingProperties<Target>) {
        const allowedLocations = ['legend', 'any', 'play area'];
        const defaultLocationForType = this.getType() === 'legend' ? 'legend' : undefined;

        const location: EffectLocation = properties.location || defaultLocationForType || 'play area';

        if(!allowedLocations.includes(location)) {
            throw new Error(`'${location}' is not a supported effect location.`);
        }

        this.abilities.persistentEffects.push(Object.assign({
            duration: 'persistent' as const,
            location: location,
            fromTrait: true
        }, properties));
    }

    resetAbilities() {
        this.abilities.reactions.forEach(reaction => reaction.resetAbilityUsage());
        this.abilities.actions.forEach(action => action.resetAbilityUsage());
    }

    updateAbilitiesBlanking(condition: (ability: Action | TechniqueAction | Reaction) => unknown = () => true, cannotBeUsed = true) {
        [...this.abilities.actions, ...this.abilities.reactions].forEach(ability => {
            if(condition(ability)) {
                ability.cannotBeUsed = cannotBeUsed;
            }
        });
    }

    hasReactionFor(event: AbilityTriggerEvent, abilityType: string) {
        return this.abilities.reactions.some(reaction => {
            if(reaction.eventType !== abilityType) {
                return false;
            }
            const listener = reaction.requireWhen()[event.name];
            return listener && Reflect.apply(listener, undefined, [event]);
        });
    }

    /**
     * Applies effect (described in `propertyFactory`) of the ability and sets duration
     * based on the default rules:
     *  - Shootout ability until end of shootout
     *  - Noon ability until end of the round (Sundown)
     *  - Reacts based on the phase they were triggered
     *
     * @param {AbilityDsl} ability
     * @param {(ability: AbilityDsl) => void} propertyFactory
     */
    applyAbilityEffect<Target extends EffectTarget>(ability: Ability, propertyFactory: EffectFactory<Target>, causedByPlayType?: AbilityPlayType) {
        if(this.game.shootout) {
            this.untilEndOfShootoutPhase(ability, propertyFactory, causedByPlayType);
        } else {
            const properties = propertyFactory(AbilityDsl);
            if(ability.playTypePlayed() === 'noon') {
                this.game.addEffect(this, Object.assign({
                    duration: 'untilEndOfRound' as const,
                    location: 'any' as const,
                    ability: ability,
                    causedByPlayType: ability.playTypePlayed()
                }, properties));
            } else {
                this.game.addEffect(this, Object.assign({
                    duration: 'untilEndOfPhase' as const,
                    location: 'any' as const,
                    phase: this.game.currentPhase,
                    ability: ability,
                    causedByPlayType: ability.playTypePlayed()
                }, properties));
            }
        }
    }

    /**
     * Applies an immediate effect which lasts until the end of the current
     * shootout round.
     */
    untilEndOfShootoutRound<Target extends EffectTarget>(ability: Ability | null | undefined, propertyFactory: EffectFactory<Target>, targetLocation: EffectLocation = 'play area', causedByPlayType?: AbilityPlayType) {
        const properties = propertyFactory(AbilityDsl);
        this.game.addEffect(this, Object.assign({
            duration: 'untilEndOfShootoutRound' as const,
            location: 'any' as const,
            targetLocation: targetLocation,
            ability: ability,
            causedByPlayType: this.buildPlayTypePlayed(ability, causedByPlayType)
        }, properties));
    }

    /**
     * Applies an immediate effect which lasts until the end of the current
     * shootout phase.
     */
    untilEndOfShootoutPhase<Target extends EffectTarget>(ability: Ability | null | undefined, propertyFactory: EffectFactory<Target>, causedByPlayType?: AbilityPlayType) {
        const properties = propertyFactory(AbilityDsl);
        this.game.addEffect(this, Object.assign({
            duration: 'untilEndOfShootoutPhase' as const,
            location: 'any' as const,
            ability: ability,
            causedByPlayType: this.buildPlayTypePlayed(ability, causedByPlayType)
        }, properties));
    }

    /**
     * Applies an immediate effect which lasts until the end of the phase.
     */
    untilEndOfPhase<Target extends EffectTarget>(ability: Ability | null | undefined, propertyFactory: EffectFactory<Target>, phaseName: EffectPhase | '' = '', causedByPlayType?: AbilityPlayType) {
        const properties = propertyFactory(AbilityDsl);
        this.game.addEffect(this, Object.assign({
            duration: 'untilEndOfPhase' as const,
            location: 'any' as const,
            phase: phaseName,
            ability: ability,
            causedByPlayType: this.buildPlayTypePlayed(ability, causedByPlayType)
        }, properties));
    }

    /**
     * Applies an immediate effect which expires at the end of the phase. Per
     * game rules this duration is outside of the phase.
     */
    atEndOfPhase<Target extends EffectTarget>(ability: Ability | null | undefined, propertyFactory: EffectFactory<Target>, phaseName: EffectPhase | '' = '', causedByPlayType?: AbilityPlayType) {
        const properties = propertyFactory(AbilityDsl);
        this.game.addEffect(this, Object.assign({
            duration: 'atEndOfPhase' as const,
            location: 'any' as const,
            phase: phaseName,
            ability: ability,
            causedByPlayType: this.buildPlayTypePlayed(ability, causedByPlayType)
        }, properties));
    }

    /**
     * Applies an immediate effect which lasts until the end of the round.
     */
    untilEndOfRound<Target extends EffectTarget>(ability: Ability | null | undefined, propertyFactory: EffectFactory<Target>, causedByPlayType?: AbilityPlayType) {
        const properties = propertyFactory(AbilityDsl);
        this.game.addEffect(this, Object.assign({
            duration: 'untilEndOfRound' as const,
            location: 'any' as const,
            ability: ability,
            causedByPlayType: this.buildPlayTypePlayed(ability, causedByPlayType)
        }, properties));
    }

    /**
     * Applies a lasting effect which lasts until an event contained in the
     * `until` property for the effect has occurred.
     */
    lastingEffect<Target extends EffectTarget>(ability: Ability | null | undefined, propertyFactory: EffectFactory<Target>, causedByPlayType?: AbilityPlayType, targetLocation: EffectLocation = 'play area') {
        const properties = propertyFactory(AbilityDsl);
        this.game.addEffect(this, Object.assign({
            duration: 'custom' as const,
            location: 'any' as const,
            ability: ability,
            targetLocation: targetLocation,
            causedByPlayType: this.buildPlayTypePlayed(ability, causedByPlayType)
        }, properties));
    }

    buildPlayTypePlayed(ability: Ability | null | undefined, causedByPlayType?: AbilityPlayType) {
        if(causedByPlayType) {
            return causedByPlayType;
        }
        return ability ? ability.playTypePlayed() : undefined;
    }

    doAction(player: Player, arg: number) {
        const action = this.abilities.actions[arg];

        if(!action) {
            return true;
        }

        action.execute(player);
        return true;
    }

    createSnapshot(): BaseCard;
    createSnapshot<Clone extends BaseCard>(clone: Clone, cloneBaseAttributes?: boolean): Clone;
    createSnapshot(clone?: BaseCard, cloneBaseAttributes = true): BaseCard {
        if(!clone) {
            clone = new BaseCard(this.owner, this.cardData);
        }

        if(cloneBaseAttributes) {
            clone = this.cloneBaseAttributes(clone);
        }
        clone.location = this.location;
        clone.blankCount = this.blankCount;
        clone.controllingPlayer = this.controllingPlayer;
        clone.gameLoc = this.gameLoc;
        clone.blanks = this.blanks;

        clone.tokens = Object.assign({}, this.tokens);
        clone.abilityRestrictions = this.abilityRestrictions;
        clone.events = this.events;
        clone.eventsForRegistration = this.eventsForRegistration;

        return clone;
    }

    cloneBaseAttributes<Clone extends BaseCard>(clone: Clone): Clone;
    cloneBaseAttributes(): undefined;
    cloneBaseAttributes(clone?: BaseCard): BaseCard | undefined {
        if(!clone) {
            return;
        }
        clone.suitReferenceArray = this.suitReferenceArray;
        clone.currentValue = this.currentValue;
        clone.currentProduction = this.currentProduction;
        clone.currentInfluence = this.currentInfluence;
        clone.currentBullets = this.currentBullets;
        clone.wealth = this.wealth;
        clone.keywords = this.keywords.clone();

        return clone;
    }

    resetForRound() {
        this.clearNew();
    }

    getPlayActions(_type?: string): (Action | TechniqueAction | ShoppinCardAction | CustomPlayAction<CardTarget, Player, Game, string, PhysicalSource>)[] {
        return [];
    }

    hasTrait(trait: string) {
        if(this.requireLegacyTraits().losesAspects.contains('traits')) {
            return false;
        }

        return !this.isFullBlank() && this.requireLegacyTraits().traits.contains(trait);
    }

    applyAnyLocationPersistentEffects() {
        for(const effect of this.abilities.persistentEffects) {
            if(effect.location === 'any') {
                this.game.addEffect(this, effect);
            }
        }
    }

    getPersistentEffects() {
        return this.abilities.persistentEffects.filter(effect => effect.location !== 'any');
    }

    applyPersistentEffects() {
        for(const effect of this.getPersistentEffects()) {
            this.game.addEffect(this, effect);
        }
    }

    entersPlay() {
    }

    leavesPlay() {
        this.resetAbilities();
        this.tokens = {};
        this.clearNew();
        this.gamelocation = '';
        this.controller = this.owner;
        this.resetStats();
    }

    clearTokens() {
        this.tokens = {};
    }

    getMenu(player: Viewer): CardMenuButton[] | undefined {
        if(!isPlayer(player)) {
            return;
        }

        let menu: CardMenuButton[] = [];
        const menuActionItems = this.getActionMenuItems(player);

        if(this.location === 'play area' && player.equals(this.controller)) {
            menu = [{ method: 'toggleUnBoot', text: 'Boot / Unboot' }];
        }
        if(!menu.length && menuActionItems.filter(menuItem =>
            menuItem.action.allowPlayer(player) && !menuItem.action.isClickToActivate() && menuItem.action.allowMenu()).length === 0) {
            return;
        }
        const menuCardActionItems = menuActionItems.filter(menuItem => menuItem.action.abilitySourceType === 'card');
        if(menuCardActionItems.length > 0) {
            let menuIcon: string | null | undefined = 'cog';
            const disabled = menuCardActionItems.every(menuItem => menuItem.item.disabled);
            if(disabled) {
                if(menuCardActionItems.length === 1) {
                    menuIcon = menuCardActionItems[0].item.menuIcon;
                } else {
                    menuIcon = null;
                }
            }
            menu = menu.concat({
                text: 'Use ability',
                method: 'useAbility',
                triggeringPlayer: 'any',
                disabled: disabled,
                menuIcon: menuIcon
            });
        }
        const menuOtherActionItems = menuActionItems.filter(menuItem => menuItem.action.abilitySourceType !== 'card');
        if(menuOtherActionItems.length > 0) {
            menu = menu.concat(menuOtherActionItems.map(menuItem => menuItem.item));
        }
        return menu;
    }

    hasEnabledCardAbility(player: Player, options: Action['options'] = {}, action?: Action | TechniqueAction) {
        const cardAbilityMenuItems = this.getActionMenuItems(player, options)
            .filter(menuItem => (!action || action === menuItem.action) && menuItem.action.abilitySourceType === 'card');
        return cardAbilityMenuItems && cardAbilityMenuItems.some(menuItem => !menuItem.item.disabled);
    }

    getActionMenuItems(player: Player, options?: Action['options']) {
        return this.abilities.actions.map((action, index) => {
            if(options) {
                action.options = Object.assign(action.options || {}, options);
            }
            return {
                action: action,
                item: action.getMenuItem(index, player)
            };
        });
    }

    toggleUnBoot(this: DrawCard, player: Player) {
        if(this.facedown || !this.controller.equals(player)) {
            return;
        }

        this.booted = !this.booted;
        const bootStatus = this.booted ? 'boots' : 'unboots';

        this.game.addAlert('danger', '{0} {1} {2}', player, bootStatus, this);
    }

    useAbility(player: Player, options: Action['options'] = {}) {
        const menuActionItems = this.getActionMenuItems(player, options).filter(menuItem => menuItem.action.abilitySourceType === 'card');
        if(menuActionItems.length === 0) {
            return;
        }
        if(menuActionItems.length === 1) {
            if(!menuActionItems[0].item.disabled) {
                this.doAction(player, menuActionItems[0].item.arg);
            }
            return;
        }
        const buttons: PromptButton<CardTarget>[] = [...menuActionItems.map(menuItem => menuItem.item), { text: 'Cancel', method: 'cancelAbilityMenu' }];
        this.game.promptWithMenu(player, this, {
            activePrompt: {
                menuTitle: 'Choose ability to execute',
                buttons: buttons
            },
            source: this
        });
    }

    cancelAbilityMenu() {
        return true;
    }

    isToken() {
        return this.hasKeyword('Token');
    }

    isUnique() {
        if(this.hasKeyword('Non-Unique') || this.hasKeyword('Token')) {
            return false;
        } else if(this.getType() === 'dude' || this.getType() === 'deed' || this.hasKeyword('Unique')) {
            return true;
        }

        return false;
    }

    isAnyBlank() {
        return this.isFullBlank() || this.isBlankExcludingKeywords();
    }

    isFullBlank() {
        return this.blanks.contains('full');
    }

    isBlankExcludingKeywords() {
        return this.blanks.contains('excludingKeywords');
    }

    isTraitBlank() {
        return this.blanks.contains('trait');
    }

    isParticipating(): boolean | null | undefined {
        return this.game.shootout && this.game.shootout.isInShootout(this);
    }

    isOpposing(player?: Player) {
        return this.isParticipating() && !this.controller.equals(player);
    }

    isInLeaderPosse() {
        return this.game.shootout && this.game.shootout.isInLeaderPosse(this);
    }

    isInOpposingPosse() {
        return this.game.shootout && this.game.shootout.isInOpposingPosse(this);
    }

    isLeader(): boolean | null | undefined {
        return this.game.shootout && this.game.shootout.leader === (this as BaseCard);
    }

    isMark(): boolean | null | undefined {
        return this.game.shootout && this.game.shootout.mark === (this as BaseCard);
    }

    setCardType(cardType: string | undefined) {
        this.cardTypeSet = cardType;
    }

    setBlank(type: string) {
        const before = this.isAnyBlank();
        const beforeTrait = this.isTraitBlank();
        this.blanks.add(type);
        const after = this.isAnyBlank();
        const afterTrait = this.isTraitBlank();

        if((!before && after) || (!beforeTrait && afterTrait)) {
            this.game.raiseEvent('onCardBlankToggled', { card: this, isBlank: after || afterTrait, blankType: type });
        }
    }

    allowGameAction(actionType: ActionNames | ActionCombination | undefined, context?: unknown, options: {isCardEffect?: boolean} = {}) {
        let currentAbilityContext = context;
        if(!currentAbilityContext) {
            if(options.isCardEffect !== false) {
                currentAbilityContext = this.game.currentAbilityContext;
            } else {
                currentAbilityContext = { game: this.game, player: this.controller };
            }
        }
        if(currentAbilityContext) {
            if(typeof currentAbilityContext !== 'object' && typeof currentAbilityContext !== 'function') {
                throw new TypeError('A restriction requires an object context');
            }
            if(!Reflect.get(currentAbilityContext, 'card')) {
                Reflect.set(currentAbilityContext, 'card', this);
            }
        }
        const callback = (restriction: Restriction) => restriction.isMatch(actionType, currentAbilityContext, this.controller);
        if(this.game.shootout && this.game.shootout.abilityRestrictions.some(callback)) {
            return false;
        }
        return !this.abilityRestrictions.some(callback);
    }

    addAbilityRestriction(restriction: Restriction) {
        this.abilityRestrictions.push(restriction);
        this.markAsDirty();
    }

    removeAbilityRestriction(restriction: Restriction) {
        this.abilityRestrictions = this.abilityRestrictions.filter(r => r !== restriction);
        this.markAsDirty();
    }

    removeEffects(condition: (effect: ManagedEffect) => unknown = () => true) {
        this.game.effectEngine.effects.forEach(effect => {
            if(condition(effect)) {
                effect.removeTarget(this);
            }
        });
    }

    clearBlank(type: string) {
        const before = this.isAnyBlank();
        const beforeTrait = this.isTraitBlank();
        this.blanks.remove(type);
        const after = this.isAnyBlank();
        const afterTrait = this.isTraitBlank();

        if((before && !after) || (beforeTrait && !afterTrait)) {
            this.game.raiseEvent('onCardBlankToggled', { card: this, isBlank: after || afterTrait, blankType: type });
        }
    }

    hasText(text: string) {
        const cardText = this.requirePrintedText().toLowerCase();
        return cardText.includes(text.toLowerCase());
    }

    isMatch(this: CardTarget, properties: CardMatchProperties<CardTarget, unknown>) {
        return CardMatcher.isMatch(this, properties);
    }

    getGameLocation(): import('./gamelocation.js').GameLocation<DudeCard, Game, LocationCard> | import('./gamelocation.js').TownSquare<DudeCard, Game> | null | undefined {
        if(!this.gamelocation) {
            return;
        }
        return this.game.findLocation(this.gamelocation);
    }

    isAdjacent(locationUuid: string) {
        if(this.location !== 'play area') {
            return false;
        }
        const gameLocationObject = this.getGameLocation();
        return gameLocationObject && gameLocationObject.isAdjacent(locationUuid);
    }

    isNearby(locationUuid: string) {
        return this.gamelocation === locationUuid || this.isAdjacent(locationUuid);
    }

    isInControlledLocation() {
        return this.locationCard.controller.equals(this.controller);
    }

    isInSameLocation(card: DrawCard | TownsquareCard) {
        const thisLocation = this.getGameLocation();
        const cardLocation = card.getGameLocation();
        return thisLocation && cardLocation && thisLocation.uuid === cardLocation.uuid;
    }

    isInTownSquare() {
        const location = this.getGameLocation();
        return location && location.isTownSquare();
    }

    isInOpponentsHome() {
        const location = this.getGameLocation();
        return location && location.isOpponentsHome(this.controller);
    }

    isInOutOfTown() {
        const location = this.getGameLocation();
        const tempLocCard = location ? location.locationCard : null;
        return tempLocCard && tempLocCard.isOutOfTown();
    }

    isInShootoutLocation() {
        if(!this.game.shootout) {
            return false;
        }
        const location = this.game.shootout.shootoutLocation;
        return location && location.uuid === this.gamelocation;
    }

    isLocationCard() {
        return false;
    }

    updateGameLocation(target: string) {
        if(this.getType() === 'dude') {
            this.gamelocation = target;
        } else if(this.getType() === 'deed') {
            this.gamelocation = this.uuid;
        }
    }

    onClick(player: Player) {
        const action = this.abilities.actions.find(action => action.isClickToActivate());
        if(action) {
            return action.execute(player) || action.deactivate(player);
        }

        return false;
    }

    getGameElementType(): 'card' {
        return 'card';
    }

    isAttachment() {
        if(['spell', 'goods'].some(type => type === this.getType())) {
            return true;
        }
    }

    isSpell() {
        return false;
    }

    coversCasualties(this: DrawCard & {isHarrowed?(): boolean}, type = 'any', context?: unknown) {
        if((context && !this.allowGameAction(type, context, { isCardEffect: false })) ||
            this.cannotBeChosenAsCasualty()) {
            return 0;
        }
        if(this.getType() === 'dude') {
            if(!this.isHarrowed) {
                throw new TypeError('A dude requires harrowed status');
            }
            const harrowCasualty = this.isHarrowed() ? 1 : 0;
            if(type === 'ace' || type === 'any') {
                return 2 + harrowCasualty;
            }
            if(type === 'discard') {
                return 1 + harrowCasualty;
            }
            return harrowCasualty;
        }
        if((this.getType() === 'goods' || this.getType() === 'spell') && this.hasKeyword('sidekick')) {
            if(type === 'ace') {
                return 0;
            }
            return 1;
        }
        return 0;
    }

    getShortSummary() {
        return {
            code: this.cardData.code,
            title: this.cardData.title,
            type: this.getType()
        };
    }

    getSummary(this: DrawCard, activePlayer: Viewer) {
        const selectionState = activePlayer.getCardSelectionState(this);
        if(!this.game.isCardVisible(this, activePlayer)) {
            const facedownSummary = {
                facedown: true,
                uuid: this.uuid,
                tokens: this.tokens,
                ...selectionState
            };
            if(this.location === 'play area') {
                return Object.assign(facedownSummary, {
                    gamelocation: this.gamelocation,
                    type_code: this.cardData.type_code
                });
            }
            return facedownSummary;
        }
        const effects = this.game.effectEngine.getAppliedEffectsOnTarget(this)
            .filter(effect => effect.effect.title).map(effect => effect.getSummary());

        const state = {
            printedStats: {
                bullets: this.cardData.bullets,
                shooter: this.cardData.shooter,
                influence: this.cardData.influence,
                control: this.cardData.control,
                value: this.cardData.rank,
                suit: this.cardData.suit,
                keywords: this.keywords.printedData,
                upkeep: this.cardData.upkeep,
                production: this.cardData.production
            },
            bullets: this.bullets,
            classType: 'card',
            code: this.cardData.code,
            cost: this.cardData.cost,
            controlled: this.owner !== this.controller,
            effects: effects,
            facedown: this.facedown,
            gamelocation: this.gamelocation,
            influence: this.influence,
            location: this.location,
            menu: this.getMenu(activePlayer),
            new: this.new,
            production: this.production,
            scripted: this.isScripted(),
            suit: this.suit,
            title: this.title,
            tokens: this.tokens,
            type_code: this.cardData.type_code,
            upkeep: Reflect.get(this, 'upkeep'),
            uuid: this.uuid,
            value: this.value,
            wealth: this.wealth
        };

        return Object.assign(state, selectionState);
    }
    private requirePrintedText(): string {
        if(this.cardData.text === undefined) {
            throw new TypeError('Printed text is missing');
        }
        return this.cardData.text;
    }
    private requireLegacyTraits() {
        if(!this.losesAspects || !this.traits) {
            throw new TypeError('Legacy trait properties are missing');
        }
        return {losesAspects: this.losesAspects, traits: this.traits};
    }
}

export = BaseCard;
