import './objectformatters.js';
import DeckBuilder = require('./DeckBuilder.js');
import GameFlowWrapper = require('./gameflowwrapper.js');
import type PlayerInteractionWrapper = require('./playerinteractionwrapper.js');
import type Player = require('../../server/game/player.js');
import type DrawCard = require('../../server/game/drawcard.js');

const proxiedMethods = [
    'startGame', 'keepStartingPosse', 'selectFirstPlayer', 'completeHighNoonPhase', 'doneHighNoonPhase',
    'completeGamblingPhase', 'completeProductionPhase', 'completeUpkeepPhase', 'completeShootoutPlaysStep', 'doneShootoutPlaysStep',
    'completeShootoutResolutionStep', 'doneShootoutResolutionStep', 'drawStartingPosse', 'skipToHighNoonPhase',
    'removeFromPosse', 'completeShootoutDrawStep', 'eachPlayerInShootoutLoseWinOrder', 'completeTakeYerLumpsStep'
] as const;

export type IntegrationContext = Pick<GameFlowWrapper, typeof proxiedMethods[number]> & {
    flow: GameFlowWrapper; game: GameFlowWrapper['game'];
    player1: PlayerInteractionWrapper; player2: PlayerInteractionWrapper;
    player1Object: Player; player2Object: Player;
    buildDeck: DeckBuilder['buildDeck'];
};
type Integration = {
    (definitions: () => void): void;
    (options: { numOfPlayers?: number }, definitions: () => void): void;
};
declare global {
    var integration: Integration;
    namespace jasmine {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars -- Match Jasmine's existing generic declaration when augmenting it.
        interface Matchers<T> {
            toHavePrompt(title: string): boolean;
            toHavePromptButton(title: string): boolean;
            toHaveDisabledPromptButton(title: string): boolean;
            toBeControlledBy(player: { name: string }): boolean;
            toAllowAbilityTrigger(card: string | { name: string }): boolean;
            toAllowSelect(card: string | { title?: string }): boolean;
        }
    }
}
const deckBuilder = new DeckBuilder();
type Wrapper = PlayerInteractionWrapper;
function buttonMatcher(disabled: boolean): jasmine.CustomMatcherFactory {
    return (util, testers) => ({ compare(actual: Wrapper, expected: string) {
        const buttons = actual.currentPrompt().buttons;
        const match = buttons.find(button => util.equals(button.text, expected, testers));
        const pass = !!match && !!match.disabled === disabled;
        const labels = buttons.map(button => `[${button.text}${button.disabled ? ' (Disabled)' : ''}]`).join('\n');
        return { pass, message: `Expected ${actual.name} ${pass ? 'not ' : ''}to have ${disabled ? 'disabled ' : ''}prompt button "${expected}". Buttons:\n${labels}` };
    } });
}
const customMatchers: jasmine.CustomMatcherFactories = {
    toHavePrompt: (util, testers) => ({ compare(actual: Wrapper, expected: string) {
        const title = actual.currentPrompt().menuTitle;
        const pass = util.equals(title, expected, testers);
        return { pass, message: `Expected ${actual.name} ${pass ? 'not ' : ''}to have prompt "${expected}". Actual: "${title}".` };
    } }),
    toHavePromptButton: buttonMatcher(false),
    toHaveDisabledPromptButton: buttonMatcher(true),
    toBeControlledBy: (util, testers) => ({ compare(actual: DrawCard, expected: Player) {
        const pass = util.equals(actual.controller.name, expected.name, testers);
        return { pass, message: `Expected ${actual.title} ${pass ? 'not ' : ''}to be controlled by ${expected.name}. Actual: ${actual.controller.name}.` };
    } }),
    toAllowAbilityTrigger: (util, testers) => ({ compare(actual: Wrapper, expected: string | { name: string }) {
        const name = typeof expected === 'string' ? expected : expected.name;
        const pass = actual.game.hasOpenReactionWindow() && actual.player.getSelectableCards().some(card => util.equals(card.title, name, testers));
        return { pass, message: `Expected ${actual.name} ${pass ? 'not ' : ''}to be allowed to trigger ${name}.` };
    } }),
    toAllowSelect: (util, testers) => ({ compare(actual: Wrapper, expected: string | { title?: string }) {
        const title = typeof expected === 'string' ? expected : expected.title;
        const pass = actual.player.getSelectableCards().some(card => util.equals(card.title, title, testers));
        return { pass, message: `Expected ${actual.name} ${pass ? 'not ' : ''}to be allowed to select ${title}.` };
    } })
};
beforeEach(() => {
    jasmine.addMatchers(customMatchers);
});

global.integration = function(options: { numOfPlayers?: number } | (() => void), definitions?: () => void) {
    const actualOptions = typeof options === 'function' ? {} : options;
    const actualDefinitions = typeof options === 'function' ? options : definitions;
    if(!actualDefinitions) {
        throw new Error('Integration definitions are required');
    }
    describe('integration', () => {
        beforeEach(function(this: IntegrationContext) {
            this.flow = new GameFlowWrapper(actualOptions);
            this.game = this.flow.game;
            for(const wrapper of this.flow.allPlayers) {
                Reflect.set(this, wrapper.name, wrapper);
                Reflect.set(this, wrapper.name + 'Object', wrapper.player);
            }
            for(const method of proxiedMethods) {
                Reflect.set(this, method, (...args: unknown[]) => Reflect.apply(this.flow[method], this.flow, args));
            }
            this.buildDeck = properties => deckBuilder.buildDeck(properties);
        });
        actualDefinitions();
    });
};
