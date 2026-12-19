import type { CardView, VisibleCard } from '../../contracts/game';
import { isVisibleCard } from '../../contracts/game';
import type { CardCallbacks, Filter, CounterInfo } from './types';
import type { CardMenuItem } from '../../contracts/socket';
export interface CardProps extends CardCallbacks { card: CardView; source: string; attIndex?: number; attPanelNumber?: number; className?: string; disableMouseOver?: boolean; filter?: Filter; handleExpand?: (event?: React.MouseEvent) => void; hideTokens?: boolean; isOpponent?: boolean; onClick?: (card: CardView) => void; orientation?: 'horizontal' | 'vertical' | 'booted'; side?: string; size?: string; style?: React.CSSProperties; wrapped?: boolean; onTouchMove?: React.TouchEventHandler }
type Props = CardProps & ReturnType<typeof useCardDrag>;
interface State {showMenu: boolean; isExpanded: boolean; isHovered?: boolean}
import React from 'react';
import classNames from 'classnames';
import { useCardDrag } from './useCardDrag';

import CardMenu from './CardMenu';
import CardCounters from './CardCounters';

export class InnerCard extends React.Component<Props, State> {
    static defaultProps = {orientation: 'vertical' as const, wrapped: true};
    shortNames: Record<string, string>;
    constructor(props: Props) {
        super(props);

        this.onMouseOver = this.onMouseOver.bind(this);
        this.onMouseOut = this.onMouseOut.bind(this);
        this.onMenuItemClick = this.onMenuItemClick.bind(this);
        this.handleExpand = this.handleExpand.bind(this);

        this.state = {
            showMenu: false,
            isExpanded: false
        };

        this.shortNames = {
            ghostrock: 'G',
            bounty: 'B'
        };
    }

    handleExpand(event?: React.MouseEvent) {
        if(event) {
            event.stopPropagation();
        }
        if(this.props.handleExpand) {
            this.props.handleExpand();
            return;
        }
        this.setState({
            isExpanded: !this.state.isExpanded
        });
    }

    onMouseOver(card: CardView) {
        if(this.props.onMouseOver) {
            this.props.onMouseOver(card);
        }
        this.setState({
            isHovered: true
        });
    }

    onMouseOut() {
        if(this.props.onMouseOut) {
            this.props.onMouseOut();
        }
        this.setState({
            isHovered: false
        });
    }

    isAllowedMenuSource() {
        if(this.props.card.selectable) {
            return false;
        }

        return this.props.source === 'play area' || this.props.source === 'legend' || this.props.source === 'hand';
    }

    onClick(event: React.MouseEvent, card: CardView) {
        event.preventDefault();
        event.stopPropagation();

        if(this.isAllowedMenuSource() && this.visibleCard?.menu && this.visibleCard?.menu.length !== 0) {
            const currentShowMenu = !this.state.showMenu;
            this.setState({ showMenu: currentShowMenu });
            if(this.props.handleMenuChange) {
                this.props.handleMenuChange(this, currentShowMenu);
            }
            return;
        }

        if(this.props.onClick) {
            this.props.onClick(card);
        }
    }

    onMenuItemClick(menuItem: CardMenuItem) {
        if(this.props.onMenuItemClick) {
            this.props.onMenuItemClick(this.props.card, menuItem);
            const currentShowMenu = !this.state.showMenu;
            this.setState({ showMenu: currentShowMenu });
            if(this.props.handleMenuChange) {
                this.props.handleMenuChange(this, currentShowMenu);
            }
        }
    }

    getCountersForCard(card: CardView): CounterInfo[] {
        if(!isVisibleCard(card)) {
            return [];
        }
        const printed = card.printedStats || {};
        let counters: CounterInfo[] = [];

        if(card.shooter !== printed.shooter || card.bullets !== printed.bullets) {
            if(card.shooter === 'Draw' && typeof card.bullets === 'number') {
                counters.push({ name: 'bullets-draw', count: card.bullets, fade: true, shortName: 'D' });
            } else if(card.shooter === 'Stud' && typeof card.bullets === 'number') {
                counters.push({ name: 'bullets-stud', count: card.bullets, fade: true, shortName: 'S' });
            }
        }

        if(typeof card.control === 'number' && card.control !== (printed.control || 0)) {
            counters.push({ name: 'card-control', count: card.control, fade: true, shortName: 'C' });
        }
        if(typeof card.influence === 'number' && card.influence !== (printed.influence || 0)) {
            counters.push({ name: 'card-influence', count: card.influence, fade: true, shortName: 'I' });
        }
        if(typeof card.value === 'number' && card.value !== (printed.value || 0)) {
            counters.push({ name: 'card-value', count: card.value, fade: true, shortName: 'V' });
        }
        if(typeof card.upkeep === 'number' && card.upkeep !== (printed.upkeep || 0)) {
            counters.push({ name: 'card-upkeep', count: card.upkeep, fade: true, shortName: 'U' });
        }
        if(typeof card.production === 'number' && card.production !== (printed.production || 0)) {
            counters.push({ name: 'card-production', count: card.production, fade: true, shortName: 'P' });
        }

        for(const [key, token] of Object.entries(card.tokens || {})) {
            counters.push({ name: key, count: token, shortName: this.shortNames[key] });
        }

        for(const attachment of card.attachments || []) {
            const attachmentCounters = this.getCountersForCard(attachment).map(counter => Object.assign({ fade: true }, counter));
            counters = counters.concat(attachmentCounters);
        }

        return counters.filter(counter => counter.count >= 0);
    }

    get visibleCard(): VisibleCard | undefined {
        return isVisibleCard(this.props.card) ? this.props.card : undefined;
    }

    getAttachments() {
        if(this.props.source !== 'play area' || !this.props.card.attachments) {
            return null;
        }

        if((this.props.card.attachments?.length || 0) <= 2 || this.state.isExpanded) {
            let index = 1;
            return this.props.card.attachments.map(attachment => {
                const returnedAttachment = (<Card key={ attachment.uuid } source={ this.props.source } card={ attachment }
                    className={ classNames('attachment', `attachment-${index}`, { 'opponent': this.props.isOpponent, 'hovered': this.state.isHovered }) }
                    wrapped={ false }
                    hideTokens
                    handleMenuChange={ this.props.handleMenuChange }
                    attIndex={ index }
                    attPanelNumber={ this.state.isExpanded ? (this.props.card.attachments?.length || 0) : 0 }
                    handleExpand={ this.handleExpand.bind(this) }
                    onMouseOver={ this.props.disableMouseOver ? undefined : this.onMouseOver.bind(this, attachment) }
                    onMouseOut={ this.props.disableMouseOver ? undefined : this.onMouseOut }
                    onClick={ this.props.onClick }
                    onMenuItemClick={ this.props.onMenuItemClick }
                    size={ this.props.size } />);

                index += 1;

                return returnedAttachment;
            });
        }

        const attachment = this.props.card.attachments[0];

        return (
            <Card key={ attachment.uuid } source={ this.props.source } card={ attachment }
                className={ classNames('attachment', 'attachment-1', { 'opponent': this.props.isOpponent, 'hovered': this.state.isHovered }) } wrapped={ false }
                hideTokens
                handleMenuChange={ this.props.handleMenuChange }
                attIndex={ 1 }
                attPanelNumber={ (this.props.card.attachments?.length || 0) }
                handleExpand={ this.handleExpand.bind(this) }
                onMouseOver={ this.props.disableMouseOver ? undefined : this.onMouseOver.bind(this, attachment) }
                onMouseOut={ this.props.disableMouseOver ? undefined : this.onMouseOut }
                onClick={ this.props.onClick }
                onMenuItemClick={ this.props.onMenuItemClick }
                size={ this.props.size } />
        );

    }

    getCardOrder() {
        if(!this.props.card.order) {
            return null;
        }

        return (<div className='card-order'>{ this.props.card.order }</div>);
    }

    showCounters() {
        if(this.props.source !== 'play area') {
            return false;
        }

        if(this.props.card.facedown || this.props.card.type_code === 'goods' || this.props.card.type_code === 'spell') {
            return false;
        }

        return true;
    }

    showMenu() {
        if(!this.isAllowedMenuSource()) {
            return false;
        }

        if(!this.visibleCard?.menu || !this.state.showMenu) {
            return false;
        }

        return true;
    }

    isFacedown() {
        return this.props.card.facedown || !this.props.card.code || this.isFiltered();
    }

    getDragFrame(image: React.ReactNode) {
        if(!this.props.isDragging) {
            return null;
        }

        let style = {};

        if(this.props.dragOffset && this.props.isDragging) {
            const x = this.props.dragOffset.x;
            const y = this.props.dragOffset.y;

            style = {
                left: x,
                top: y
            };
        }

        return (
            <div className='drag-preview' style={ style }>
                { image }
            </div>);
    }

    showUnscripted(classOrientation: Record<string, boolean | undefined>) {
        if(this.visibleCard?.scripted || this.isFacedown()) {
            return null;
        }

        const unscriptImageClass = classNames('unscripted-image', this.sizeClass, classOrientation);

        return (<div className='card-unscripted'>
            <img className={ unscriptImageClass } src='/img/tokens/scripted_skull.png' />;
        </div>);
    }

    showEffects(card: CardView, classOrientation: Record<string, boolean | undefined>) {
        if(!isVisibleCard(card) || !card.effects || !card.effects.length || this.isFacedown()) {
            return null;
        }
        const gameActionsWithIcons = ['increaseBullets', 'decreaseBullets', 'increaseInfluence', 'decreaseInfluence',
            'increaseControl', 'decreaseControl', 'increaseValue', 'decreaseValue', 'increaseProduction', 'decreaseProduction',
            'increaseUpkeep', 'decreaseUpkeep', 'setAsDraw', 'setAsStud'];
        const effects = card.effects.filter(effect => {
            if(!effect.fromTrait && effect.duration === 'persistent') {
                return false;
            }
            if(!effect.gameAction || effect.gameAction === '') {
                return true;
            }
            if(gameActionsWithIcons.includes(effect.gameAction)) {
                return false;
            }
            return true;
        });
        if(!effects.length) {
            return null;
        }

        const effectsImageClass = classNames('effects-image', this.sizeClass, classOrientation);

        return (<div className='card-effects'>
            <img className={ effectsImageClass } src='/img/tokens/effects.png' />;
        </div>);
    }

    isFiltered() {
        if(!this.props.filter) {
            return false;
        }
        if(this.props.filter.suit && this.visibleCard?.suit !== this.props.filter.suit) {
            return true;
        }
        if(!this.getCardKeywords().length && this.props.filter.keywords && this.props.filter.keywords.length) {
            return true;
        }
        return this.props.filter.keywords && !this.props.filter.keywords.every(keyword =>
            this.getCardKeywords().includes(keyword));
    }

    getCardKeywords() {
        if(!this.visibleCard?.printedStats || !this.visibleCard?.printedStats?.keywords) {
            return [];
        }
        return this.visibleCard?.printedStats?.keywords;
    }

    getCard() {
        if(!this.props.card) {
            return <div />;
        }

        const className = this.props.className ? this.props.className : '';
        const classOrientation = {
            'horizontal': this.props.orientation === 'horizontal',
            'vertical': this.props.orientation !== 'horizontal' && this.props.orientation !== 'booted' && !this.props.card.booted,
            'booted': this.props.orientation === 'booted' || this.props.card.booted || this.props.orientation === 'horizontal'
        };

        const cardClass = classNames('card', `card-type-${this.props.card.type_code}`, className, this.sizeClass, this.statusClass, {
            'custom-card': this.props.card.code && this.props.card.code.startsWith('custom'),
            'horizontal': this.props.orientation !== 'vertical' || this.props.card.booted,
            'vertical': this.props.orientation === 'vertical' && !this.props.card.booted,
            'unselectable': this.props.card.unselectable,
            'dragging': this.props.isDragging,
            'opponent': this.props.isOpponent,
            'play-area': this.props.source === 'play area',
            'hovered': this.state.isHovered,
            'booted': this.props.orientation === 'booted' || this.props.card.booted || this.props.orientation === 'horizontal'
        });
        const imageClass = classNames('card-image', this.sizeClass, classOrientation);

        const image = <img className={ imageClass } src={ this.imageUrl } draggable={ false } />;

        const content = this.props.connectDragSource(
            <div className='card-frame' data-card-uuid={ this.props.card.uuid }
                onMouseDown={ event => {
                    if(event.button === 0) {
                        event.preventDefault();
                        window.getSelection()?.removeAllRanges();
                    }
                } }
                onDragStart={ event => event.preventDefault() }>
                { this.getDragFrame(image) }
                { this.getCardOrder() }
                <div className={ cardClass }
                    onMouseOver={ this.props.disableMouseOver ? undefined : this.onMouseOver.bind(this, this.props.card) }
                    onMouseOut={ this.props.disableMouseOver ? undefined : this.onMouseOut }
                    onClick={ ev => this.onClick(ev, this.props.card) }>
                    <div>
                        { this.props.attPanelNumber && this.props.attIndex === 1 &&
                            <div className='att-header' onClick={ this.handleExpand }>
                                <span className='glyphicon glyphicon-th-list'/>
                                { ` (${this.props.attPanelNumber})` }
                            </div>
                        }
                        { image }
                    </div>
                    { this.showCounters() ? <CardCounters counters={ this.getCountersForCard(this.props.card) } /> : null }
                    { this.showUnscripted(classOrientation) }
                    { this.showEffects(this.props.card, classOrientation) }
                </div>
                { this.showMenu() ?
                    <CardMenu menu={ this.visibleCard?.menu } isBottom={ !this.props.isOpponent && this.props.side === 'our-side' }
                        isBooted={ this.props.card.booted } onMenuItemClick={ this.onMenuItemClick } />
                    : null }
            </div>);

        return this.props.connectDragPreview(content);
    }

    get imageUrl() {
        let image = 'cardback.jpg';

        if(!this.isFacedown()) {
            image = `${this.props.card.code}.jpg`;
        }

        return '/img/cards/' + image;
    }

    get sizeClass() {
        const sizeName = this.props.size ? this.props.size : 'normal';
        return {
            [sizeName]: sizeName !== 'normal'
        };
    }

    get statusClass() {
        if(!this.props.card) {
            return undefined;
        }

        if(this.props.card.selected) {
            return 'selected';
        } else if(this.props.card.selectable) {
            return 'selectable';
        } else if(this.props.card.shootoutStatus === 'calling out' || this.props.card.shootoutStatus === 'called out') {
            if(this.visibleCard?.controlled) {
                return 'callout controlled';
            }
            return 'callout';
        } else if(this.props.card.shootoutStatus === 'leader shooter') {
            return 'shooter-attack';
        } else if(this.props.card.shootoutStatus === 'mark shooter') {
            return 'shooter-defend';
        } else if(this.props.card.shootoutStatus === 'leader posse') {
            return 'attacking';
        } else if(this.props.card.shootoutStatus === 'mark posse') {
            return 'defending';
        } else if(this.visibleCard?.controlled) {
            return 'controlled';
        }

        return '';
    }

    render() {
        let className = 'card-wrapper';
        const isOppInOtherSide = this.props.isOpponent && this.props.side === 'other-side';
        const attNumber = this.props.card.attachments ? (this.props.card.attachments?.length || 0) : 0;
        if((this.state.isExpanded || attNumber === 2) && isOppInOtherSide) {
            if(attNumber > 2) {
                className += ' expanded-' + ((this.props.card.attachments?.length || 0) - 1);
            } else {
                className += ' expanded';
            }
        }
        if(this.props.wrapped) {
            return (
                <div className={ className } style={ this.props.style }>
                    { this.getCard() }
                    { this.getAttachments() }
                </div>);
        }

        return this.getCard();
    }
}

function Card(props: CardProps) {
    const drag = useCardDrag(props.card, props.source);
    return <InnerCard { ...props } { ...drag } />;
}

export default Card;
