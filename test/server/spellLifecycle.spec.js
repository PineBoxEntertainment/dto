const Spell = require('../../server/game/spell.js');
const SpellAction = require('../../server/game/spellaction.js');
const SpellReaction = require('../../server/game/spellreaction.js');
const SpellBeforeReaction = require('../../server/game/spellbeforereaction.js');
const SpellJobAction = require('../../server/game/spelljobaction.js');
const Event = require('../../server/game/event.js');

function fixture(casterCount = 1) {
    const card = {title: 'Test spell', getType: () => 'spell', location: 'play area', hasKeyword: () => false, isAnyBlank: () => false};
    const player = {cardsInPlay: [], isAllowed: () => true, isSpectator: () => false, canTrigger: () => true,
        pullForSkill: jasmine.createSpy('pull')};
    card.controller = {equals: value => value === player};
    const game = {allCards: [], currentPlayWindow: {}, townsquare: {locationCard: card}, getPlayers: () => [player],
        getCurrentPlayWindowName: () => 'high noon', pushAbilityContext: () => {}, popAbilityContext: () => {},
        isShootoutPlayWindow: () => false, wasHeadlineUsed: () => false,
        addMessage: jasmine.createSpy('message'), promptForSelect: jasmine.createSpy('select'),
        startShootout: jasmine.createSpy('job'), resolveGameAction: () => ({thenExecute: () => {}})};
    for(let index = 0; index < casterCount; index++) {
        player.cardsInPlay.push({location: 'play area', getType: () => 'dude',
            canCastSpell: function(spell) {
                return this.location === 'play area' && spell === card; 
            },
            getSkillForCard: () => 'shaman'});
    }
    const success = jasmine.createSpy('success'); const fail = jasmine.createSpy('fail');
    const properties = {difficulty: 8, onSuccess: success, onFail: fail};
    const spell = new Spell({card, game}, properties);
    const context = {game, player, source: card};
    return {card, player, game, properties, success, fail, spell, context};
}

describe('spell lifecycle', () => {
    it('rejects absent success handlers and non-spell cards', () => {
        const {game, card} = fixture();
        expect(() => new Spell({game, card}, {})).toThrowError('Spell Actions must have a `onSuccess` property.');
        card.getType = () => 'dude';
        expect(() => new Spell({game, card}, {onSuccess: () => true})).toThrowError('This is not a spell card!');
    });
    it('selects the sole eligible caster and preserves permission method binding', () => {
        const {spell, context, player, game, card} = fixture();
        player.cardsInPlay.push({getType: () => 'goods', location: 'play area'});
        spell.executeSpell(context);
        expect(context.caster).toBe(player.cardsInPlay[0]);
        expect(game.promptForSelect).not.toHaveBeenCalled();
        expect(player.pullForSkill).toHaveBeenCalledWith(8, 'shaman', jasmine.objectContaining({pullingDude: context.caster, source: card}), context);
    });
    it('prompts for multiple casters and resolves the selected one', () => {
        const {spell, context, player, game} = fixture(2);
        spell.executeSpell(context);
        const prompt = game.promptForSelect.calls.mostRecent().args[1];
        expect(prompt.context).toBe(context); expect(prompt.activePromptTitle).toBe('Select spell caster for Test spell');
        expect(prompt.cardCondition(player.cardsInPlay[0])).toBe(true); expect(prompt.cardCondition({})).toBe(false);
        expect(player.pullForSkill).not.toHaveBeenCalled();
        expect(prompt.onSelect(player, player.cardsInPlay[1])).toBe(true);
        expect(context.caster).toBe(player.cardsInPlay[1]); expect(player.pullForSkill).toHaveBeenCalled();
    });
    it('keeps the empty-caster selection prompt instead of manufacturing a caster', () => {
        const {spell, context, player, game} = fixture(0);
        spell.executeSpell(context);
        expect(game.promptForSelect).toHaveBeenCalled(); expect(player.pullForSkill).not.toHaveBeenCalled();
        expect(context.caster).toBeUndefined();
    });
    it('checks eligibility with the legacy caster-object result', () => {
        const {spell, player} = fixture();
        expect(spell.canBeCasted(player)).toBe(player.cardsInPlay[0]);
        player.cardsInPlay[0].canCastSpell = () => false;
        expect(spell.canBeCasted(player)).toBeUndefined();
    });
    it('executes the ability handler before dynamic difficulty and preserves live caster changes', () => {
        const {spell, context, player} = fixture(2);
        spell.difficulty = value => value.bonus;
        const handler = jasmine.createSpy('handler').and.callFake(value => {
            value.bonus = 11; value.caster = player.cardsInPlay[1];
        });
        context.caster = player.cardsInPlay[0]; spell.castSpell(context, handler);
        expect(handler).toHaveBeenCalledWith(context); expect(context.difficulty).toBe(11);
        expect(player.pullForSkill.calls.mostRecent().args[2].pullingDude).toBe(player.cardsInPlay[1]);
    });
    it('forwards success and failure pull contexts to the original callbacks', () => {
        const {spell, context, player, success, fail} = fixture();
        spell.executeSpell(context);
        const handlers = player.pullForSkill.calls.mostRecent().args[2];
        const result = {pull: {isSuccessful: true}};
        handlers.successHandler(result); handlers.failHandler(result);
        expect(success).toHaveBeenCalledWith(result); expect(fail).toHaveBeenCalledWith(result);
    });
    it('retains absent difficulty and optional failure/ability handlers', () => {
        const {game, card, context, player} = fixture();
        const spell = new Spell({game, card}, {onSuccess: () => true});
        spell.executeSpell(context);
        expect(player.pullForSkill.calls.mostRecent().args[0]).toBeUndefined();
        expect(spell.onFail(context)).toBe(true);
    });
    it('logs target and untargeted casts with the selected caster', () => {
        const {spell, game, context} = fixture();
        spell.executeSpell(context);
        expect(game.addMessage.calls.mostRecent().args.length).toBe(5);
        context.target = {}; spell.castSpell(context);
        expect(game.addMessage.calls.mostRecent().args[5]).toBe(context.target);
    });
    it('preserves caster objects/undefined in action and reaction requirement results', () => {
        for(const Wrapper of [SpellAction, SpellReaction, SpellBeforeReaction]) {
            const {game, player, card, properties} = fixture();
            properties.when = {onTest: () => true};
            const ability = new Wrapper(game, card, properties);
            const context = Wrapper === SpellAction ? ability.createContext(player) : ability.createContext(new Event('onTest', {}))[0];
            expect(ability.meetsRequirements(context)).toBe(player.cardsInPlay[0]);
            player.cardsInPlay = []; expect(ability.meetsRequirements(context)).toBeUndefined();
            ability.cannotBeUsed = true; expect(ability.meetsRequirements(context)).toBe(false);
        }
    });
    it('schedules wrapper usage before the pull resolves without executing success early', () => {
        const {game, player, card, properties, success} = fixture();
        const action = new SpellAction(game, card, properties);
        action.executeHandler(action.createContext(player));
        expect(action.usage.useCount).toBe(1); expect(success).not.toHaveBeenCalled();
        const result = {}; player.pullForSkill.calls.mostRecent().args[2].successHandler(result);
        expect(success).toHaveBeenCalledWith(result);
    });
    it('preserves spell-job property mutation and starts the job only on a successful spell', () => {
        const {game, player, card} = fixture(); const onSuccess = jasmine.createSpy('job success');
        const properties = {difficulty: 7, jobProperties: {title: 'Job spell', onSuccess}};
        const action = new SpellJobAction(game, card, properties);
        expect(action.onSuccess).toBe(onSuccess); expect(properties.onSuccess).not.toBe(onSuccess);
        expect(properties.title).toBe('Job spell');
        const context = action.createContext(player); context.costs.bootLeader = player.cardsInPlay[0]; context.target = {};
        action.executeHandler(context); expect(game.startShootout).not.toHaveBeenCalled();
        player.pullForSkill.calls.mostRecent().args[2].successHandler(context);
        expect(game.startShootout).toHaveBeenCalledWith(context.costs.bootLeader, context.target, context);
    });
});
