import type React from 'react';
import type { CardView, PlayerView, ShootoutView, VisibleCard } from '../../contracts/game';
import type { CardMenuItem } from '../../contracts/socket';
import type { BoundActions } from '../../ReduxActions/connect';
import type * as actions from '../../actions';
export type SendGameMessage = BoundActions<typeof actions>['sendGameMessage'];
export interface MenuOwner { setState(state: {showMenu: boolean}): void }
export interface Filter { suit: string | null; keywords: string[] | null }
export interface PopupItem { text?: React.ReactNode; icon?: string; handler?: () => void; disabled?: boolean; close?: boolean; showPopup?: boolean; filterProperty?: keyof Filter; isKeywordFilter?: boolean; keywordHandler?: (keywords: string[]) => void }
export interface CounterInfo { name: string; count: number; shortName?: string; icon?: string; fade?: boolean; cancel?: boolean }
// Missing seats are a presentation state, not synthetic wire players.
export type BoardPlayer = Partial<Omit<PlayerView, 'outfit' | 'stats' | 'user'>> & {
    cardPiles: PlayerView['cardPiles'] & {outOfGamePile?: CardView[]};
    locations: PlayerView['locations']; outfit?: CardView | null;
    stats?: PlayerView['stats'] | null; user?: PlayerView['user'] | null;
    showBgTexture?: boolean; numDrawCards?: number; revealTopCard?: boolean; showDeck?: boolean;
};
export type EffectsObject = CardView | BoardPlayer | ShootoutView | {classType: 'card'; uuid: string; title?: string};
export interface CardCallbacks {
    onMouseOver?: (card: CardView) => void; onMouseOut?: () => void;
    onCardClick?: (card: CardView) => void;
    onMenuItemClick?: (card: CardView, item: CardMenuItem) => void;
    handleMenuChange?: (owner: MenuOwner, open: boolean) => void;
    onDragDrop?: (card: CardView, source: string, target: string, location?: {uuid?: string}, playerName?: string) => void;
}
export interface PileProps extends CardCallbacks {
    cards?: CardView[]; source?: string; title?: string; className?: string;
    cardSize?: string; size?: string; popupCardSize?: string; cardCount?: number;
    filter?: Filter; isKeywordFilter?: boolean; popupLocation?: 'top' | 'bottom'; side?: 'top' | 'bottom';
    popupMenu?: PopupItem[]; menu?: PopupItem[]; topCard?: CardView;
    orientation?: 'vertical' | 'horizontal' | 'booted'; playerName?: string;
    disableMouseOver?: boolean; hiddenTopCard?: boolean; disablePopup?: boolean;
    closeOnClick?: boolean; showIfVisible?: boolean; groupVisibleCards?: boolean;
    maxCards?: number; popupStayOpen?: boolean; isMe?: boolean; spectating?: boolean;
    revealTopCard?: boolean; showDeck?: boolean;
    onPopupChange?: (event: {source?: string; visible: boolean}) => void;
    onPopupClose?: () => void; onShuffleClick?: () => void;
    onDiscardSelectedClick?: (type: string) => void;
    onTouchMove?: React.TouchEventHandler;
}
export type VisibleStats = Pick<VisibleCard, 'bullets' | 'control' | 'influence' | 'value' | 'upkeep' | 'production'>;
