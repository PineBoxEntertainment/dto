import type Game from '../../server/game/game.js';
import type Player from '../../server/game/player.js';
import type DrawCard from '../../server/game/drawcard.js';
import type {PlayTarget, StandardPlayContext} from '../../server/game/types/standardPlay.js';
import DudeCard = require('../../server/game/dudecard.js');
import PlayWindow = require('../../server/game/gamesteps/playwindow.js');
import {game as gameFixture, player as playerFixture, card as cardFixture} from '../helpers/fixtures.js';
import {spyMethods} from '../helpers/spies.js';
import {defined} from '../helpers/assertions.js';
import {actionContext} from '../helpers/actionContext.js';
import Event = require('../../server/game/event.js');
import type {SpellProperties} from '../../server/game/types/spells.js';
import type {AbilityTriggerEvent} from '../../server/game/types/triggeredAbilities.js';
type Context = StandardPlayContext & {bonus?: number};
type Properties = SpellProperties<Context> & {when?: {onTest: () => boolean}};
import Spell = require('../../server/game/spell.js');
import SpellAction = require('../../server/game/spellaction.js');
import SpellReaction = require('../../server/game/spellreaction.js');
import SpellBeforeReaction = require('../../server/game/spellbeforereaction.js');
import SpellJobAction = require('../../server/game/spelljobaction.js');

function fixture(casterCount = 1) {
    const game = spyMethods(gameFixture(), ['addMessage', 'promptForSelect', 'startShootout', 'resolveGameAction', 'getPlayers']);
    const player = spyMethods(playerFixture(game), ['pullForSkill']);
    player.isAllowed = () => true; player.canTrigger = () => true;
    const card = cardFixture(player, {title: 'Test spell', type_code: 'spell'});
    card.location = 'play area'; card.hasKeyword = () => false; card.isAnyBlank = () => false;
    game.currentPlayWindow = new PlayWindow(game, 'high noon', 'Choose action');
    game.getPlayers.and.returnValue([player]); game.getCurrentPlayWindowName = () => 'high noon';
    game.isShootoutPlayWindow = () => false; game.wasHeadlineUsed = () => false;
    game.resolveGameAction.and.returnValue(new Event('resolved', {}));
    for(let index = 0; index < casterCount; index++) {
        const caster = new DudeCard(player, {type_code: 'dude'});
        caster.location = 'play area';
        caster.canCastSpell = function(spell) {
            return this.location === 'play area' && spell === card;
        };
        caster.getSkillForCard = () => 'shaman';
        player.cardsInPlay.push(caster);
    }
    const success = jasmine.createSpy('success'); const fail = jasmine.createSpy('fail');
    const properties: Properties = {difficulty: 8, onSuccess: success, onFail: fail};
    const spell = new Spell<PlayTarget, Player, Context>({card, game}, properties);
    const context: Context = actionContext(game, player, card);
    return {card, player, game, properties, success, fail, spell, context};
}

describe('spell lifecycle', () => {
    it('rejects absent success handlers and non-spell cards', () => {
        const {game, card} = fixture();
        expect(() => Reflect.construct(Spell, [{game, card}, {}])).toThrowError('Spell Actions must have a `onSuccess` property.');
        card.getType = () => 'dude';
        expect(() => new Spell<PlayTarget, Player, Context>({game, card}, {onSuccess: () => true})).toThrowError('This is not a spell card!');
    });
    it('selects the sole eligible caster and preserves permission method binding', () => {
        const {spell, context, player, game, card} = fixture();
        player.cardsInPlay.push(cardFixture(player, {type_code: 'goods'}));
        spell.executeSpell(context);
        expect(context.caster).toBe(casterAt(player, 0));
        expect(game.promptForSelect).not.toHaveBeenCalled();
        expect(player.pullForSkill).toHaveBeenCalledWith(8, 'shaman', jasmine.objectContaining({pullingDude: context.caster, source: card}), context);
    });
    it('prompts for multiple casters and resolves the selected one', () => {
        const {spell, context, player, game} = fixture(2);
        spell.executeSpell(context);
        const prompt = game.promptForSelect.calls.mostRecent().args[1] as Parameters<Game['promptForSelect']>[1];
        const condition = prompt.cardCondition;
        if(typeof condition !== 'function') {
            throw new Error('Expected caster predicate');
        }
        expect(prompt.context).toBe(context); expect(prompt.activePromptTitle).toBe('Select spell caster for Test spell');
        expect(condition(casterAt(player, 0), undefined)).toBe(true); expect(condition(cardFixture(player), undefined)).toBe(false);
        expect(player.pullForSkill).not.toHaveBeenCalled();
        expect(defined(prompt.onSelect)(player, defined(player.cardsInPlay[1]))).toBe(true);
        expect(context.caster).toBe(casterAt(player, 1)); expect(player.pullForSkill).toHaveBeenCalled();
    });
    it('keeps the empty-caster selection prompt instead of manufacturing a caster', () => {
        const {spell, context, player, game} = fixture(0);
        spell.executeSpell(context);
        expect(game.promptForSelect).toHaveBeenCalled(); expect(player.pullForSkill).not.toHaveBeenCalled();
        expect(context.caster).toBeUndefined();
    });
    it('checks eligibility with the legacy caster-object result', () => {
        const {spell, player} = fixture();
        expect(spell.canBeCasted(player)).toBe(casterAt(player, 0));
        const caster = player.cardsInPlay[0];
        if(!(caster instanceof DudeCard)) {
            throw new Error('Expected caster');
        }
        caster.canCastSpell = () => false;
        expect(spell.canBeCasted(player)).toBeUndefined();
    });
    it('executes the ability handler before dynamic difficulty and preserves live caster changes', () => {
        const {spell, context, player} = fixture(2);
        spell.difficulty = value => defined(value.bonus);
        const handler = jasmine.createSpy('handler').and.callFake((value: Context) => {
            value.bonus = 11; value.caster = casterAt(player, 1);
        });
        context.caster = casterAt(player, 0); spell.castSpell(context, handler);
        expect(handler).toHaveBeenCalledWith(context); expect(context.difficulty).toBe(11);
        expect(player.pullForSkill.calls.mostRecent().args[2].pullingDude).toBe(player.cardsInPlay[1]);
    });
    it('forwards success and failure pull contexts to the original callbacks', () => {
        const {spell, context, player, success, fail} = fixture();
        spell.executeSpell(context);
        const handlers = player.pullForSkill.calls.mostRecent().args[2];
        const result = actionContext(gameFixture(), player);
        result.pull = {isSuccessful: true, pulledValue: 4, pulledSuit: 'spades', pulledCard: cardFixture(player)};
        handlers.successHandler(result); handlers.failHandler(result);
        expect(success).toHaveBeenCalledWith(result); expect(fail).toHaveBeenCalledWith(result);
    });
    it('retains absent difficulty and optional failure/ability handlers', () => {
        const {game, card, context, player} = fixture();
        const spell = new Spell<PlayTarget, Player, Context>({game, card}, {onSuccess: () => true});
        spell.executeSpell(context);
        expect(player.pullForSkill.calls.mostRecent().args[0]).toBeUndefined();
        expect(spell.onFail(context)).toBe(true);
    });
    it('logs target and untargeted casts with the selected caster', () => {
        const {spell, game, context} = fixture();
        spell.executeSpell(context);
        expect(game.addMessage.calls.mostRecent().args.length).toBe(5);
        context.target = cardFixture(context.player); spell.castSpell(context);
        expect(game.addMessage.calls.mostRecent().args[5]).toBe(context.target);
    });
    it('preserves caster objects/undefined in action and reaction requirement results', () => {
        const actionFixture = fixture();
        const action = new SpellAction<PlayTarget, Player, Game, string, DrawCard>(actionFixture.game, actionFixture.card, actionFixture.properties);
        const actionContext = action.createContext(actionFixture.player);
        expect(action.meetsRequirements(actionContext)).toBe(casterAt(actionFixture.player, 0));
        actionFixture.player.cardsInPlay = [];
        expect(action.meetsRequirements(actionContext)).toBeUndefined();
        action.cannotBeUsed = true;
        expect(action.meetsRequirements(actionContext)).toBe(false);
        for(const Wrapper of [SpellReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>,
            SpellBeforeReaction<PlayTarget, Player, AbilityTriggerEvent, Game, string, DrawCard>]) {
            const {game, player, card, success, fail} = fixture();
            const reactionProperties = {difficulty: 8, onSuccess: success, onFail: fail, when: {onTest: () => true}};
            const ability = new Wrapper(game, card, reactionProperties);
            const context = defined(ability.createContext(new Event('onTest', {}))[0]);
            expect(ability.meetsRequirements(context)).toBe(casterAt(player, 0));
            player.cardsInPlay = []; expect(ability.meetsRequirements(context)).toBeUndefined();
            ability.cannotBeUsed = true; expect(ability.meetsRequirements(context)).toBe(false);
        }
    });
    it('schedules wrapper usage before the pull resolves without executing success early', () => {
        const {game, player, card, properties, success} = fixture();
        const action = new SpellAction<PlayTarget, Player, Game, string, DrawCard>(game, card, properties);
        action.executeHandler(action.createContext(player));
        expect(action.usage.useCount).toBe(1); expect(success).not.toHaveBeenCalled();
        const result = actionContext(game, player, card); player.pullForSkill.calls.mostRecent().args[2].successHandler(result);
        expect(success).toHaveBeenCalledWith(result);
    });
    it('preserves spell-job property mutation and starts the job only on a successful spell', () => {
        const {game, player, card} = fixture(); const onSuccess = jasmine.createSpy('job success');
        const properties: SpellJobAction.Properties<PlayTarget, Player, Game, string, DrawCard> & {onSuccess?: unknown} = {difficulty: 7, jobProperties: {title: 'Job spell', onSuccess}};
        const action = new SpellJobAction<PlayTarget, Player, Game, string, DrawCard>(game, card, properties);
        expect(action.onSuccess).toBe(onSuccess); expect(properties.onSuccess).not.toBe(onSuccess);
        expect(properties.title).toBe('Job spell');
        const context = action.createContext(player); context.costs.bootLeader = casterAt(player, 0); context.target = cardFixture(player);
        action.executeHandler(context); expect(game.startShootout).not.toHaveBeenCalled();
        player.pullForSkill.calls.mostRecent().args[2].successHandler(context);
        expect(game.startShootout).toHaveBeenCalledWith(context.costs.bootLeader, context.target, context);
    });
});

function casterAt(player: Player, index: number): DudeCard {
    const card = player.cardsInPlay[index];
    if(!(card instanceof DudeCard)) {
        throw new Error('Expected spell caster');
    }
    return card;
}
