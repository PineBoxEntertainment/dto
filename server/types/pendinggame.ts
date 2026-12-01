import type User = require('../models/User.js');
import type { CardReference, EventData, RestrictedListData } from './cards.js';
import type { DeckData } from './deck.js';
import type { UserSettings } from './user.js';
import type { NewGameRequest } from './socket.js';

export interface PendingGameDetails extends Omit<NewGameRequest, 'eventId'> {
    event?: EventData;
    restrictedList?: RestrictedListData;
}
export interface PendingParticipant {
    id: string;
    name: string;
    user: User;
    owner?: boolean;
    left?: boolean;
    disconnected?: boolean;
    settings?: UserSettings;
    argType?: 'player';
    deck?: DeckData;
    outfit?: { cardData: CardReference };
    legend?: { cardData: CardReference };
}
export interface PendingAutomaton {
    name: string;
    user: { username: string; settings: UserSettings; forSoloPlayer: true };
    isAutomaton: true;
    deck?: DeckData;
    outfit?: { cardData: CardReference };
    legend?: { cardData: CardReference };
}
