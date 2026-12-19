import type TownsquareCard = require('./townsquarecard.js');
import type { BountyCollector, ActionContext } from './types/gameActions.js';
import type BaseCard = require('./basecard.js');
import type Player = require('./player.js');
import type Spectator = require('./spectator.js');
import type AnonymousSpectator = require('./anonymousspectator.js');
import type { EngineCardData, NumericStat } from './types/physicalCards.js';
import type { MovementOptions } from './types/movementActions.js';
import type { AdjacencyLocation } from './types/board.js';

type Viewer = Player | Spectator | AnonymousSpectator;
type SkillBonus = number | ((skill: string) => NumericStat);
type MoveLocation = AdjacencyLocation & {isTownSquare(): boolean};
import DrawCard = require('./drawcard.js');
import TradingPrompt = require('./gamesteps/highnoon/tradingprompt.js');
import GameActions = require('./GameActions');
import Constants = require('./Constants/index.js');
const {ShootoutStatuses, Tokens} = Constants;
import NullEvent = require('./NullEvent.js');
import SpellCard = require('./spellcard.js');
import ActionCard = require('./actioncard.js');
import AbilityDsl = require('./abilitydsl.js');
import PhaseNames = require('./Constants/PhaseNames.js');
import PlayingTypes = require('./Constants/PlayingTypes.js');

class DudeCard extends DrawCard {
    gritFunc: ((grit: number, context: unknown) => NumericStat) | null;
    currentDeedInfluence: number;
    acceptedCallout: boolean;
    calloutRefusalDiscardCost: number;
    skillKfBonuses: {bonus: SkillBonus; source: unknown}[];
    skillKfConditions: {condition: (card: DrawCard) => unknown; skillnameOrKF: string; source?: BaseCard}[];
    studReferenceArray: {source: unknown; shooter: string | null | undefined}[];
    spellFunc: (spell: SpellCard) => boolean | null | undefined;
    constructor(owner: Player, cardData: EngineCardData) {
        super(owner, cardData);

        this.gritFunc = null;
        this.currentDeedInfluence = 0;

        this.acceptedCallout = false;
        this.calloutRefusalDiscardCost = 0;
        this.skillKfBonuses = [];
        this.skillKfConditions = [];
        this.studReferenceArray = [];
        this.studReferenceArray.unshift({ source: 'default', shooter: this.cardData.shooter});
        this.spellFunc = spell => {
            if(spell.isTotem()) {
                return spell.gamelocation === this.gamelocation;
            }
            return spell.parent === this;
        };
        this.persistentEffect({
            condition: () => this.controller.outfit &&
                    !this.belongsToGang(this.controller.getFaction()) &&
                    !this.belongsToGang('neutral'),
            match: this,
            effect: AbilityDsl.effects.dynamicUpkeep(() => this.influence),
            fromTrait: false
        });
        this.persistentEffect({
            condition: () => this.location === 'play area' && this.isKungFu(),
            match: this,
            effect: AbilityDsl.effects.dynamicValue(() => this.getKungFuRating()),
            fromTrait: false
        });
        this.setupDudeCardAbilities();
    }

    get bullets() {
        const tempBullets = super.bullets;
        if(this.maxBullets && this.maxBullets < Number(tempBullets)) {
            return this.maxBullets;
        }
        return tempBullets;
    }

    set bullets(amount: NumericStat) {
        super.bullets = amount;
    }

    get shooter() {
        return this.studReferenceArray[0].shooter;
    }

    get deedInfluence() {
        if(this.currentDeedInfluence < 0) {
            return 0;
        }
        return this.currentDeedInfluence;
    }

    set deedInfluence(amount: number) {
        this.currentDeedInfluence = amount;
    }

    getStat(statName: string | undefined): NumericStat {
        if(statName === undefined) {
            throw new TypeError('A stat name is required');
        }
        if(statName.startsWith('skill:')) {
            const skillName = statName.split(':')[1];
            return this.getSkillRating(skillName);
        }
        switch(statName) {
            // TODO M2 need to separate general influence and influence for controling deeds
            case 'influence':
                return this.influence;
            case 'influence:deed':
                return Number(this.influence) + this.deedInfluence;
            case 'bullets':
                return this.bullets;
            case 'bounty':
                return this.bounty;
        }
    }

    getSkills(onlyCastingSkills = false) {
        const skills = [];
        for(const keyword of this.keywords.getValues()) {
            if(keyword === 'huckster' || keyword === 'shaman' || keyword === 'blessed' ||
                (keyword === 'mad scientist' && !onlyCastingSkills)) {
                skills.push(keyword);
            }
        }
        return skills;
    }

    getSkillRating(skillNameOrKF: string) {
        const baseSkillRating = this.keywords.getSkillRating(skillNameOrKF);
        if(baseSkillRating === null || baseSkillRating === undefined) {
            return;
        }
        return baseSkillRating;
    }

    getSkillCheckBonus(skillNameOrKF: string) {
        return this.skillKfBonuses.reduce((aggregator, bonus) => {
            if(typeof(bonus.bonus) === 'function') {
                return aggregator + (bonus.bonus(skillNameOrKF) || 0);
            }
            return aggregator + bonus.bonus;
        }, 0);
    }

    getSkillForCard(spellOrGadget: DrawCard) {
        const condObj = this.skillKfConditions.find(condObj => condObj.condition(spellOrGadget));
        if(condObj) {
            return condObj.skillnameOrKF;
        }
        if(spellOrGadget.isGadget()) {
            return 'mad scientist';
        }
        if(spellOrGadget.getType() !== 'goods' && spellOrGadget.getType() !== 'spell') {
            return;
        }
        if(spellOrGadget.isMiracle()) {
            return 'blessed';
        }
        if(spellOrGadget.isHex()) {
            return 'huckster';
        }
        if(spellOrGadget.isSpirit() || spellOrGadget.isTotem()) {
            return 'shaman';
        }
    }

    getKungFuRating(_card?: DrawCard) {
        return this.getSkillRating('kung fu');
    }

    belongsToGang(gang: string | 0 | undefined) {
        return this.gang_code.some(value => value === gang);
    }

    canPerformSkillOn(spellOrGadget: DrawCard) {
        const skillName = this.getSkillForCard(spellOrGadget);
        if(!skillName) {
            return false;
        }
        const skillRating = this.getSkillRating(skillName);
        return skillRating !== null && skillRating !== undefined;
    }

    /**
     * Returns Grit (value + bullets + influence) of a dude.
     * @param {AbilityContext} context This context is needed for specific cards (e.g. Lorena Corbett)
     * @returns {number}
     */
    getGrit(context?: unknown): NumericStat {
        const currentGrit = Number(this.value) + Number(this.bullets) + Number(this.influence);
        if(this.gritFunc) {
            return this.gritFunc(currentGrit, context);
        }
        return currentGrit;
    }

    modifyDeedInfluence(amount: number, applying = true) {
        this.currentDeedInfluence += amount;

        const params = {
            card: this,
            amount: amount,
            applying: applying
        };
        this.game.raiseEvent('onCardDeedInfluenceChanged', params);
    }

    private requireSingleTarget(target: DrawCard | TownsquareCard | (DrawCard | TownsquareCard)[] | null | undefined): DrawCard | TownsquareCard {
        if(!target || Array.isArray(target)) {
            throw new TypeError('This action requires one target');
        }
        return target;
    }

    private requireDudeTarget(target: DrawCard | TownsquareCard | (DrawCard | TownsquareCard)[] | null | undefined): DudeCard {
        if(!(target instanceof DudeCard)) {
            throw new TypeError('A callout requires a dude');
        }
        return target;
    }

    private requireTradeTargets(target: DrawCard | TownsquareCard | (DrawCard | TownsquareCard)[] | null | undefined): DrawCard[] {
        if(!Array.isArray(target)) {
            throw new TypeError('Trading requires an attachment collection');
        }
        return target.map(card => {
            if(!(card instanceof DrawCard)) {
                throw new TypeError('Trading requires physical cards');
            }
            return card;
        });
    }

    private requireHome() {
        const outfit = this.controller.outfit;
        if(!outfit) {
            throw new TypeError('A dude requires its controller outfit');
        }
        return outfit;
    }

    setupDudeCardAbilities() {
        this.action({
            title: 'Move',
            abilitySourceType: 'game',
            condition: () => this.game.currentPhase === PhaseNames.HighNoon && !this.booted,
            target: { cardType: 'location' },
            targetController: 'current',
            actionContext: { card: this, gameAction: 'moveDude' },
            handler: context => {
                this.game.resolveGameAction(GameActions.moveDude({
                    card: this,
                    targetUuid: this.requireSingleTarget(context.target).uuid,
                    options: {
                        isCardEffect: false
                    }
                }), context);
            },
            player: this.controller,
            printed: false
        });
        this.action({
            title: 'Call Out',
            abilitySourceType: 'game',
            condition: () => this.game.currentPhase === PhaseNames.HighNoon && !this.booted,
            target: {
                activePromptTitle: 'Select dude to call out',
                cardCondition: card => card instanceof DudeCard && card.getType() === 'dude' && !!this.gamelocation &&
                    card.gamelocation === this.gamelocation &&
                    (!this.game.isHome(this.gamelocation, card.controller) || card.canBeCalledOutAtHome()) &&
                    card.uuid !== this.uuid &&
                    !card.controller.equals(this.controller) &&
                    !this.cannotMakeCallout(card),
                autoSelect: false,
                gameAction: 'callout'
            },
            targetController: 'opponent',
            handler: context => {
                this.game.resolveGameAction(GameActions.callOut({
                    caller: this,
                    callee: this.requireDudeTarget(context.target),
                    isCardEffect: false
                }), context);
            },
            player: this.controller,
            printed: false
        });
        this.action({
            title: 'Trade',
            abilitySourceType: 'game',
            condition: () => this.game.currentPhase === PhaseNames.HighNoon &&
                this.isInControlledLocation() &&
                this.hasAttachmentForTrading(),
            target: {
                activePromptTitle: 'Select attachment(s) to trade',
                multiSelect: true,
                numCards: 0,
                cardCondition: card => card instanceof DrawCard && this.canTradeGoods(card)
            },
            targetController: 'current',
            handler: context => {
                this.game.queueStep(new TradingPrompt(this.game, context.player, this.requireTradeTargets(context.target)));
            },
            player: this.controller,
            printed: false
        });
    }

    createSnapshot(): DudeCard;
    createSnapshot<Clone extends DudeCard>(clone: Clone, cloneBaseAttributes?: boolean): Clone;
    createSnapshot(clone?: DudeCard, cloneBaseAttributes = true): DudeCard {
        if(!clone) {
            clone = new DudeCard(this.owner, this.cardData);
        }
        clone = super.createSnapshot(clone, cloneBaseAttributes);

        clone.currentUpkeep = this.currentUpkeep;
        clone.calloutRefusalDiscardCost = this.calloutRefusalDiscardCost;
        if(cloneBaseAttributes) {
            clone.studReferenceArray = this.studReferenceArray;
        }

        return clone;
    }

    addStudEffect(source: unknown, shooterType: string | null | undefined) {
        this.studReferenceArray.unshift({ source: source, shooter: shooterType});
        this.game.raiseEvent('onDudeBecomesStud', { card: this });
    }

    removeStudEffect(source: unknown) {
        this.studReferenceArray = this.studReferenceArray.filter(studRef => studRef.source !== source);
    }

    sendHome(options: MovementOptions = {}, context?: ActionContext) {
        if(this.isAtHome()) {
            if(options.needToBoot) {
                this.game.resolveGameAction(GameActions.bootCard({ card: this }), context).thenExecute(() =>
                    this.game.addMessage('{0} sends {1} home booted', this.controller, this));
            }
        } else {
            this.game.resolveGameAction(GameActions.moveDude({ card: this, targetUuid: this.requireHome().uuid, options }), context);
        }
        if(options.fromPosse && this.game.shootout && !options.isAfterJob) {
            this.game.resolveGameAction(GameActions.removeFromPosse({ card: this }), context);
        }
    }

    moveToLocation(destinationUuid: string, options: MovementOptions = {}) {
        const origin = this.getGameLocation();
        if(origin) {
            origin.removeDude(this);
            this.game.raiseEvent('onDudeLeftLocation', { card: this, gameLocation: origin, options });
        }
        const destination = this.game.findLocation(destinationUuid);
        if(destination && this.location !== 'out of game') {
            destination.addDude(this);
            this.game.raiseEvent('onDudeEnteredLocation', { card: this, gameLocation: destination, options });
        }
    }

    upgrade(expDude: DudeCard) {
        expDude.controller.moveCard(expDude, 'play area', { raiseEvents: false });

        expDude.shootoutStatus = this.shootoutStatus;
        expDude.booted = this.booted;
        expDude.tokens = Object.assign({}, this.tokens);
        expDude.parent = this.parent;
        expDude.location = this.location;
        expDude.gameLoc = this.gameLoc;
        expDude.events = this.events;
        expDude.eventsForRegistration = this.eventsForRegistration;

        const allEffects = this.game.effectEngine.getAllEffectsOnCard(this);
        allEffects.forEach(effect => {
            effect.removeTarget(this);
            effect.addAndApplyTarget(expDude);
            if(Array.isArray(effect.match)) {
                if(effect.match.includes(this)) {
                    effect.match = effect.match.filter(matchTarget => matchTarget !== this);
                    effect.match.push(expDude);
                }
            } else if(typeof effect.match !== 'function' && this.equals(effect.match)) {
                effect.match = expDude;
            }
        });

        expDude.attachments = [];
        this.attachments.forEach(attachment => {
            expDude.controller.attach(attachment, expDude, PlayingTypes.Upgrade);
        });

        this.controller.moveCard(this, 'discard pile', { raiseEvents: false });
    }

    canRejectCallout(fromDude: DudeCard, canReject: boolean) {
        if(!canReject) {
            return false;
        }
        if(fromDude.calloutCannotBeRefused(this) || this.cannotRefuseCallout(fromDude)) {
            return false;
        }
        if(fromDude.calloutRefusalDiscardCost > 0 && fromDude.getCalloutRefusalDiscardCards(this.controller).length < fromDude.calloutRefusalDiscardCost) {
            return false;
        }
        const tempContext = { game: this.game, player: this.controller };
        return this.canRefuseWithoutGoingHomeBooted() || (this.allowGameAction('boot', tempContext) && this.allowGameAction('moveDude', tempContext));
    }

    canTradeGoods(card: DrawCard) {
        return card.getType() === 'goods' &&
        this.equals(card.parent) &&
        !this.hasBeenTraded(card) &&
        !card.cannotBeTraded();
    }

    callOut(card: DudeCard, canReject = true) {
        this.game.raiseEvent('onDudeCalledOut', { caller: this, callee: card, canReject: canReject });
        this.shootoutStatus = ShootoutStatuses.CallingOut;
        card.shootoutStatus = ShootoutStatuses.CalledOut;
        if(!card.booted && card.canRejectCallout(this, canReject)) {
            card.controller.decideCallout(this, card);
        } else {
            this.acceptCallout(card.controller, card.uuid);
        }
    }

    acceptCallout(player: Player, targetUuid: string) {
        const targetDude = player.findCardInPlayByUuid(targetUuid);
        if(!(targetDude instanceof DudeCard)) {
            return false;
        }
        this.acceptedCallout = true;
        this.game.addMessage('{0} uses {1} to call out {2} who accepts', this.owner, this, targetDude);
        this.game.raiseEvent('onDudeAcceptedCallOut', { caller: this, callee: targetDude });
        return true;
    }

    rejectCallout(player: Player, targetUuid: string) {
        const targetDude = player.findCardInPlayByUuid(targetUuid);
        if(!(targetDude instanceof DudeCard)) {
            return false;
        }
        if(targetDude.booted || !targetDude.canRejectCallout(this, true)) {
            return this.acceptCallout(player, targetUuid);
        }
        const discardCost = this.calloutRefusalDiscardCost;
        if(discardCost > 0) {
            const context = { game: this.game, player, source: this, resolutionStage: 'cost' as const };
            const resumeDecision = () => {
                if(!targetDude.booted && targetDude.canRejectCallout(this, true)) {
                    player.decideCallout(this, targetDude);
                } else {
                    this.acceptCallout(player, targetUuid);
                }
            };
            this.game.promptForSelect(player, {
                activePromptTitle: `Discard ${discardCost} card(s) to refuse the callout`,
                context,
                mode: 'exactly',
                numCards: discardCost,
                multiSelect: true,
                isCardEffect: false,
                cardCondition: card => card instanceof DrawCard && this.getCalloutRefusalDiscardCards(player).includes(card),
                onSelect: (_player, selected) => {
                    if(!Array.isArray(selected) || selected.length !== discardCost || new Set(selected).size !== discardCost ||
                        !selected.every((card): card is DrawCard => card instanceof DrawCard && this.getCalloutRefusalDiscardCards(player).includes(card))) {
                        return false;
                    }
                    const payment = this.game.resolveGameAction(GameActions.simultaneously(selected.map(card => GameActions.discardCard({
                        card, options: { isCardEffect: false }
                    }))), context);
                    // A cancelled event skips its post-handlers, so check payment in a separate step.
                    this.game.queueSimpleStep(() => {
                        if(payment.resolved) {
                            this.finishRejectCallout(targetDude);
                        } else {
                            resumeDecision();
                        }
                    });
                    return true;
                },
                onCancel: () => {
                    resumeDecision();
                    return true;
                },
                source: this
            });
            return true;
        }
        return this.finishRejectCallout(targetDude);
    }

    private getCalloutRefusalDiscardCards(player: Player) {
        const context = { game: this.game, player, source: this, resolutionStage: 'cost' as const };
        return player.hand.filter(card => card.controller === player && card.location === 'hand' &&
            GameActions.discardCard({ card, options: { isCardEffect: false } }).allow(context));
    }

    private finishRejectCallout(targetDude: DudeCard) {
        this.shootoutStatus = ShootoutStatuses.None;
        targetDude.shootoutStatus = ShootoutStatuses.None;
        this.acceptedCallout = false;
        this.game.addMessage('{0} uses {1} to call out {2} who refuses', this.controller, this, targetDude);
        if(!targetDude.canRefuseWithoutGoingHomeBooted()) {
            this.game.resolveGameAction(GameActions.sendHome({ card: targetDude, options: { isCardEffect: false, reason: 'callout_reject' } })).thenExecute(event => {
                if(event instanceof NullEvent) {
                    return;
                }
                if(!('handlerReplaced' in event && event.handlerReplaced)) {
                    this.game.addMessage('{0}\'s dude {1} runs home to mama after they refused callout from {2}', targetDude.controller, targetDude, this);
                }
            });
        } else {
            this.game.addMessage('{0}\'s dude {1} stays put after they refused callout from {2}', targetDude.controller, targetDude, this);
        }
        this.game.raiseEvent('onDudeRejectedCallOut', { caller: this, callee: targetDude });
        return true;
    }

    hasHorse() {
        return this.hasAttachment(att => att.hasKeyword('Horse'));
    }

    hasWeapon() {
        return this.hasAttachment(att => att.hasKeyword('Weapon'));
    }

    checkWeaponLimit(): {limit: number; cards: DrawCard[]} | null | undefined {
        const weapons = this.getAttachmentsByKeywords(['weapon']);
        if(weapons && weapons.length > 1) {
            return {
                limit: 1,
                cards: weapons
            };
        }
        return null;
    }

    checkHorseLimit() {
        const horses = this.getAttachmentsByKeywords(['horse']);
        if(horses && horses.length > 1) {
            return {
                limit: 1,
                cards: horses
            };
        }
        return null;
    }

    checkAttireLimit() {
        const attires = this.getAttachmentsByKeywords(['attire']);
        if(attires && attires.length > 1) {
            return {
                limit: 1,
                cards: attires
            };
        }
        return null;
    }

    hasSidekick() {
        return this.hasAttachment(att => att.hasKeyword('Sidekick'));
    }

    hasAttire() {
        return this.hasAttachment(att => att.hasKeyword('Attire'));
    }

    // what can be in `moveOptions` can be found in `player.moveDude()`
    canMoveWithoutBooting(moveOptions: MovementOptions & {dude?: DudeCard; origin?: MoveLocation; destination?: MoveLocation}) {
        return this.options.contains('canMoveWithoutBooting', moveOptions);
    }

    canJoinWithoutMoving() {
        return this.options.contains('canJoinWithoutMoving', this);
    }

    cannotBootToJoinFromAdjacent() {
        return this.options.contains('cannotBootToJoinFromAdjacent', this);
    }

    canJoinWithoutBooting() {
        return this.options.contains('canJoinWithoutBooting', this);
    }

    canJoinWhileBooted() {
        return this.options.contains('canJoinWhileBooted', this);
    }

    canBeCalledOutAtHome() {
        return this.options.contains('canBeCalledOutAtHome', this);
    }

    canCallOutAdjacent() {
        return this.options.contains('canCallOutAdjacent', this);
    }

    getMoveOptions() {
        return {
            moveToPosse: !this.canJoinWithoutMoving(),
            needToBoot: !this.canJoinWithoutBooting(),
            allowBooted: !this.canJoinWhileBooted()
        };
    }

    requirementsToMove(origin: MoveLocation, destination: MoveLocation, options: MovementOptions = {}) {
        if(origin.uuid === destination.uuid) {
            return { canMove: false };
        }

        if(this.booted) {
            if((!options.needToBoot && options.isCardEffect) || options.allowBooted) {
                return { canMove: true, needToBoot: false };
            }
            return { canMove: false };
        }

        if(this.canMoveWithoutBooting(Object.assign(options, { dude: this, origin, destination }))) {
            return { canMove: true, needToBoot: false };
        }

        if(options.isCardEffect) {
            return { canMove: true, needToBoot: options.needToBoot};
        }

        if(options.needToBoot === null || options.needToBoot === undefined) {
            if(!origin.isAdjacent(destination.uuid)) {
                return { canMove: true, needToBoot: true };
            }
            if(origin.isTownSquare()) {
                if(destination.uuid === this.requireHome().uuid) {
                    return { canMove: true, needToBoot: true };
                }
            } else if(origin.uuid !== this.requireHome().uuid) {
                return { canMove: true, needToBoot: true };
            }
            return { canMove: true, needToBoot: false };
        }

        return { canMove: true, needToBoot: options.needToBoot };
    }

    needToMoveToJoinPosse() {
        const shootout = this.game.shootout;
        if(!shootout) {
            return false;
        }
        return this.gamelocation !== shootout.gamelocation;
    }

    requirementsToJoinPosse(allowBooted = false) {
        if(!this.needToMoveToJoinPosse()) {
            return { canJoin: true, needToBoot: false };
        }
        const shootout = this.game.shootout;
        if(!shootout) {
            return { canJoin: false };
        }
        if(this.isAdjacent(shootout.gamelocation) && (!this.booted || allowBooted)) {
            if(this.cannotBootToJoinFromAdjacent()) {
                return { canJoin: false };
            }
            return { canJoin: true, needToBoot: true };
        }

        if(shootout.isJob() && shootout.belongsToLeaderPlayer(this) && (!this.booted || allowBooted)) {
            if(this.gamelocation === shootout.leader.gamelocation) {
                return { canJoin: true, needToBoot: true };
            }
            if(this.isAdjacent(shootout.leader.gamelocation)) {
                if(this.cannotBootToJoinFromAdjacent()) {
                    return { canJoin: false };
                }
                return { canJoin: true, needToBoot: true };
            }
        }

        return { canJoin: false };
    }

    canLeadJob(player: Player) {
        if(!this.controller.equals(player)) {
            return false;
        }
        if(this.booted) {
            return false;
        }
        return true;
    }

    moveToShootoutLocation(options: MovementOptions = {}): boolean {
        const shootout = this.game.shootout;
        if(!shootout) {
            throw new TypeError('Moving to a posse requires a shootout');
        }
        if(this.gamelocation === shootout.gamelocation) {
            return true;
        }
        if(shootout.isJob()) {
            // if this shootout is a Job, all dudes that had to be booted should already be booted.
            options.needToBoot = false;
        }
        const updatedOptions = Object.assign({ isCardEffect: false, needToBoot: true, allowBooted: false, toPosse: true }, options);
        const event = this.game.resolveGameAction(GameActions.moveDude({
            card: this,
            targetUuid: shootout.gamelocation,
            options: updatedOptions
        }), options.context || { game: this.game, player: this.controller });
        return !(event instanceof NullEvent);
    }

    get bounty() {
        return this.tokens[Tokens.bounty] || 0;
    }

    increaseBounty(amount = 1, max = 999) {
        if(amount <= 0 || this.bounty >= max) {
            return;
        }
        let realAmount = amount;
        if(this.bounty + amount > max) {
            realAmount = max - this.bounty;
        }
        this.modifyToken(Tokens.bounty, realAmount);
        this.game.raiseEvent('onCardBountyChanged', { card: this, amount: realAmount });
    }

    decreaseBounty(amount = 1, min = 0) {
        if(amount <= 0 || this.bounty <= min) {
            return;
        }
        let realAmount = amount;
        if(this.bounty - amount < min) {
            realAmount = this.bounty - min;
        }
        this.modifyToken(Tokens.bounty, realAmount * -1);
        this.game.raiseEvent('onCardBountyChanged', { card: this, amount: realAmount * -1 });
    }

    collectBounty(player?: BountyCollector) {
        this.game.raiseEvent('onBountyCollected', { card: this, collector: player }, (event: {collector?: BountyCollector; card: DudeCard}) => {
            if(!event.collector) {
                throw new TypeError('Collecting bounty requires a collector');
            }
            event.collector.modifyGhostRock(event.card.bounty);
            event.card.game.addMessage('{0} collects {1} GR bounty for {2}.', event.collector, event.card.bounty, event.card);
        });
    }

    isWanted() {
        return this.tokens[Tokens.bounty] > 0;
    }

    isStud() {
        return this.studReferenceArray[0].shooter === 'Stud';
    }

    isDraw() {
        return this.studReferenceArray[0].shooter === 'Draw';
    }

    isDrawAfterShootout() {
        const clonedGame = this.game.simulateEndOfShootout();
        const clonedCard = clonedGame.findCardInPlayByUuid(this.uuid);
        if(!(clonedCard instanceof DudeCard)) {
            throw new TypeError('Simulated dude is absent');
        }
        return clonedCard.isDraw();
    }

    isHarrowed() {
        return this.hasKeyword('harrowed');
    }

    isSkilled() {
        return this.hasKeyword('mad scientist') || this.isSpellcaster();
    }

    isSpellcaster() {
        return this.hasKeyword('blessed') || this.hasKeyword('huckster') || this.hasKeyword('shaman');
    }

    isKungFu() {
        return this.hasKeyword('kung fu');
    }

    canCastSpell(spell: DrawCard) {
        if(!(spell instanceof SpellCard)) {
            return false;
        }
        return !this.cannotCastSpell(spell) &&
            this.canPerformSkillOn(spell) &&
            this.spellFunc(spell);
    }

    canPerformTechnique(card: DrawCard) {
        if(!(card instanceof ActionCard) || !card.hasKeyword('technique')) {
            return false;
        }
        const kfRating = this.getKungFuRating(card);
        return kfRating !== null && kfRating !== undefined;
    }

    cannotCastSpell(spell: DrawCard) {
        return this.options.contains('cannotCastSpell', spell);
    }

    addSkillKfBonus(bonus: SkillBonus, source: unknown) {
        this.skillKfBonuses.push({ bonus, source });
    }

    removeSkillKfBonus(source: unknown) {
        this.skillKfBonuses = this.skillKfBonuses.filter(bonus => bonus.source !== source);
    }

    leavesPlay() {
        const currentLocation = this.getGameLocation();
        if(currentLocation) {
            currentLocation.removeDude(this);
        }
        super.leavesPlay();

        if(this.isParticipating() && this.game.shootout) {
            this.game.raiseEvent('onDudeLeftPosse', { card: this, shootout: this.game.shootout }, event => {
                event.shootout?.removeFromPosse(event.card);
            });
        }
        this.studReferenceArray = [];
        this.studReferenceArray.unshift({ source: 'default', shooter: this.cardData.shooter});
    }

    getSummary(activePlayer: Viewer) {
        const drawCardSummary = super.getSummary(activePlayer);

        const publicSummary = {
            shooter: this.shooter
        };

        if(drawCardSummary.facedown) {
            return Object.assign(drawCardSummary, publicSummary);
        }

        return Object.assign(drawCardSummary, publicSummary, {});
    }
}

export = DudeCard;
