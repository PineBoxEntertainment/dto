import type { AbilityPlayType } from './types/resolution.js';
interface RestrictionContext<Context> { player: unknown; ability?: {playTypePlayed(context: Context): AbilityPlayType | undefined} | null }
type Controller = 'any' | 'current' | 'opponent';
class CannotRestriction<Context extends RestrictionContext<Context> = RestrictionContext<unknown>> {
    type: string;
    playType: AbilityPlayType | 'game';
    controller: Controller;
    condition: ((context: Context) => unknown) | null;

    static forAnyPlayType<Context extends RestrictionContext<Context>>(type: string, condition?: ((context: Context) => unknown) | null, controller?: Controller) {
        return new CannotRestriction<Context>(type, 'any', controller, condition);
    }

    static forAnyType<Context extends RestrictionContext<Context>>(playType: AbilityPlayType | 'game', condition?: ((context: Context) => unknown) | null, controller?: Controller) {
        return new CannotRestriction<Context>('any', playType, controller, condition);
    }

    constructor(type: string, playType: AbilityPlayType | 'game', controller: Controller = 'any', condition: ((context: Context) => unknown) | null = () => true) {
        this.type = type;
        this.playType = playType;
        this.controller = controller;
        this.condition = condition;
    }

    isMatch(type: string, abilityContext: Context, targetController: unknown) {
        let abilityPlayType = abilityContext.ability ? abilityContext.ability.playTypePlayed(abilityContext) : 'game';
        return (this.type === type || this.type === 'any') &&
            (this.playType === abilityPlayType || this.playType === 'any') && 
            this.matchesController(abilityContext.player, targetController) && 
            this.checkCondition(abilityContext);
    }

    matchesController(abilityPlayer: unknown, targetController: unknown) {
        if(this.controller === 'any') {
            return true;
        }
        if(this.controller === 'current') {
            return targetController === abilityPlayer;
        }
        if(this.controller === 'opponent') {
            return targetController !== abilityPlayer;
        }
    }

    checkCondition(context: Context) {
        if(!this.condition) {
            return true;
        }

        return this.condition(context);
    }
}

export = CannotRestriction;
