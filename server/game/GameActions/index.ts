import type Game = require('../game.js');
import type Player = require('../player.js');
import type DrawCard = require('../drawcard.js');
import type TownsquareCard = require('../townsquarecard.js');
import type {ParentContext, ActionContract, ActionEvent} from '../types/actionComposition.js';
import type {CardActionContext} from '../types/cardActions.js';
import type {EventNode} from '../types/events.js';
import type {SearchProperties, SearchContext} from '../types/searchActions.js';
type Target = DrawCard | TownsquareCard;
type EngineContext = CardActionContext<Target, Player, Game, string, DrawCard>;
type FactoryContext = ParentContext<Target, Player, Game>;

function factory<Properties extends object, Event extends ActionEvent<Event>>(action: ActionContract<Properties, Event>) {
    function create<Context extends FactoryContext = EngineContext>(properties: (context: Context) => Properties): AbilityAdapter<Target, Player, Game, Context, Properties, Event>;
    function create(properties: Properties): AbilityAdapter<Target, Player, Game, import('../types/gameActions.js').ActionContext | undefined, Properties, Event>;
    function create<Context extends FactoryContext = EngineContext>(properties: Properties | ((context: Context) => Properties)) {
        if(typeof properties === 'function') {
            return new AbilityAdapter<Target, Player, Game, Context, Properties, Event>(action, properties);
        }
        return new AbilityAdapter<Target, Player, Game, import('../types/gameActions.js').ActionContext | undefined, Properties, Event>(action, properties);
    }
    return create;
}
import AbilityAdapter = require('./AbilityAdapter.js');
import AceCard = require('./AceCard.js');
import AddBounty = require('./AddBounty.js');
import AddToHand = require('./AddToHand.js');
import BootCard = require('./BootCard.js');
import CallOut = require('./CallOut.js');
import CancelEffects = require('./CancelEffects.js');
import ChooseGameAction = require('./ChooseGameAction.js');
import DecreaseCasualties = require('./DecreaseCasualties.js');
import DiscardCard = require('./DiscardCard.js');
import DiscardTopCards = require('./DiscardTopCards.js');
import DrawCards = require('./DrawCards.js');
import GainGhostRock = require('./GainGhostRock.js');
import IncreaseCasualties = require('./IncreaseCasualties.js');
import JoinPosse = require('./JoinPosse.js');
import LookAtDeck = require('./LookAtDeck.js');
import LookAtHand = require('./LookAtHand.js');
import MoveBounty = require('./MoveBounty.js');
import MoveDude = require('./MoveDude.js');
import MoveGhostRock = require('./MoveGhostRock.js');
import PlaceToken = require('./PlaceToken.js');
import PutIntoPlay = require('./PutIntoPlay.js');
import RemoveBounty = require('./RemoveBounty.js');
import RemoveFromGame = require('./RemoveFromGame.js');
import RemoveFromPosse = require('./RemoveFromPosse.js');
import ReturnCardToHand = require('./ReturnCardToHand.js');
import RevealTopCards = require('./RevealTopCards.js');
import Search = require('./Search.js');
import SendHome = require('./SendHome.js');
import Shuffle = require('./Shuffle.js');
import ShuffleIntoDeck = require('./ShuffleIntoDeck.js');
import SimultaneousAction = require('./SimultaneousAction.js');
import TakeControl = require('./TakeControl.js');
import UnbootCard = require('./UnbootCard.js');

const GameActions = {
    /**
     * Adds bounty.
     *
     * @param {*} props properties:
     *  - `card`: card to which the bounty will be added
     *  - `amount` (1): amount of bounty to be added
     *  - `maxAmount` (999): maximum amount of bounty for a card for this action
     */
    addBounty: factory(AddBounty),
    /**
     * Aces card.
     *
     * @param {*} props properties:
     *  - `card`: card to be aced
     *  - `source`: source location of the card to be aced
     */
    aceCard: factory(AceCard),
    addToHand: factory(AddToHand),
    bootCard: factory(BootCard),
    /**
     * Calls out a dude.
     *
     * @param {*} props properties:
     *  - `caller`: dude who is doing the Call out
     *  - `callee`: dude who is being Called out
     *  - `isCardEffect` (true): **true** if the call out comes from the effect of a card.\
     *  - `canReject` (true): **true** if the callee can reject the call out.\
     */
    callOut: factory(CallOut),
    cancelEffects: factory(CancelEffects),
    choose: <Context extends FactoryContext = EngineContext>(props: Record<string, (context: Context) => unknown>) => new AbilityAdapter<Target, Player, Game, Context, Context, ReturnType<ChooseGameAction<Context>['createEvent']>>(
        new ChooseGameAction<Context>(props), context => context
    ),
    /**
     * Decreases player casualties.
     *
     * @param {*} props properties:
     *  - `player`: player for which casualties should be decreased
     *  - `amount` (999): amount of casualties to be prevented (decreased).
     *      Default is 999 which basically means all casualties are prevented.
     */
    decreaseCasualties: factory(DecreaseCasualties),
    /**
     * Discards card.
     *
     * @param {*} props properties:
     *  - `card`: card to be discarded
     *  - `source`: source location of the card to be discarded
     */
    discardCard: factory(DiscardCard),
    discardTopCards: factory(DiscardTopCards),
    drawCards: factory(DrawCards),
    gainGhostRock: factory(GainGhostRock),
    /**
     * Increases player casualties.
     *
     * @param {*} props properties:
     *  - `player`: player for which casualties should be increased
     *  - `amount` (1): amount of casualties to be increased
     */
    increaseCasualties: factory(IncreaseCasualties),
    /**
     * Adds dude to posse, and optionally also moves them into the shootout location.
     *
     * @param {*} props properties:
     *  - `card`: dude to join the posse
     *  - `options`: {\
     *      _isCardEffect_ (true): **true** if the move comes from the effect of a card.\
     *      _moveToPosse_ (true): **true** if the dude should be moved into the shootout location.\
     *      _needToBoot_ (false): **true** if dude has to boot to perform the move, **false** otherwise.\
     *      &nbsp;&nbsp;&nbsp;This option has effect only if moveToPosse is true\
     *      _allowBooted_ (true): **true** if even the booted dude can join, **false** otherwise.\
     *      &nbsp;&nbsp;&nbsp;This option has effect only if moveToPosse is true\
     *  }
     */
    joinPosse: factory(JoinPosse),
    lookAtDeck: factory(LookAtDeck),
    lookAtHand: factory(LookAtHand),
    moveBounty: factory(MoveBounty),
    /**
     * Moves dude from one game location in play area to other.
     *
     * @param {*} props properties:
     *  - `card`: dude to be moved
     *  - `targetUuid`: UUID of the location card (can be deed, townsquare or outfit)
     *  - `options`: {\
     *      _isCardEffect_ (true): **true** if the move comes from the effect of a card\
     *      _needToBoot_ (false): **true** if dude has to boot to perform the move\
     *      &nbsp;&nbsp;&nbsp;**false** if dude does not boot to perform the move\
     *      &nbsp;&nbsp;&nbsp;**null** if the booting will be decided based on the game rules\
     *      _allowBooted_ (true): **true** if even the booted dude can be moved\
     *  }
     */
    moveDude: factory(MoveDude),
    moveGhostRock: factory(MoveGhostRock),
    placeToken: factory(PlaceToken),
    putIntoPlay: factory(PutIntoPlay),
    /**
     * Removes bounty.
     *
     * @param {*} props properties:
     *  - `card`: card from which the bounty will be removed
     *  - `options`: {\
     *      _removeAll_ (false): **true** if all bounty should be removed, **false** otherwise\
     *      _amount_ (1): amount of the bounty to be removed\
     *  }
     */
    removeBounty: factory(RemoveBounty),
    removeFromGame: factory(RemoveFromGame),
    removeFromPosse: factory(RemoveFromPosse),
    returnCardToHand: factory(ReturnCardToHand),
    revealTopCards: factory(RevealTopCards),
    /**
     * Searches specific location for a card(s).
     *
     * @param {*} props properties:
     *  - title
     *  - gameAction,
     *  - location,
     *  - match,
     *  - message,
     *  - cancelMessage,
     *  - topCards,
     *  - numToSelect,
     *  - player,
     *  - searchedPlayer
     *  - handler
     */
    search: <Context extends FactoryContext & SearchContext = EngineContext>(props: SearchProperties<Context>) => new AbilityAdapter<Target, Player, Game, Context, {context: Context}, ReturnType<Search<Context>['createEvent']>>(
        new Search<Context>(props), context => ({ context })
    ),
    /**
     * Sends dude home by moving him to outfit location.
     *
     * @param {*} props properties:
     *  - `card`: dude to be sent home
     *  - `options`: {\
     *      _isCardEffect_ (true): **true** if the action comes from the effect of a card\
     *      _needToBoot_ (true): **true** if dude will be sent home booted, **false** otherwise\
     *      _allowBooted_ (true): **true** if even the booted dude can be sent home, **false** otherwise\
     *  }
     */
    sendHome: factory(SendHome),
    shuffle: factory(Shuffle),
    shuffleIntoDeck: factory(ShuffleIntoDeck),
    simultaneously: function<Context extends object | undefined = import('../types/gameActions.js').ActionContext | undefined>(actions: ActionContract<Context, EventNode>[] | ((context: Context) => ActionContract<Context, EventNode>[])) {
        return new SimultaneousAction<Target, Player, Game, Context>(actions);
    },
    takeControl: factory(TakeControl),
    unbootCard: factory(UnbootCard)
};

export = GameActions;
