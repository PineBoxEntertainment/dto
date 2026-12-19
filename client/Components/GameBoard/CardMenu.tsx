import type { CardMenuButton } from '../../contracts/game';
interface Props {menu?: CardMenuButton[]; isBooted?: boolean; isBottom?: boolean; onMenuItemClick?: (item: CardMenuButton) => void}
import React from 'react';

import classNames from 'classnames';

class CardMenu extends React.Component<Props> {
    onMenuItemClick(menuItem: CardMenuButton) {
        if(!menuItem.disabled && this.props.onMenuItemClick) {
            this.props.onMenuItemClick(menuItem);
        }
    }

    render() {
        let menuIndex = 0;
        const menuItems = (this.props.menu || []).map(menuItem => {
            const className = classNames('menu-item', {
                'disabled': !!menuItem.disabled
            });
            let spanClass = 'card-menu';
            if(menuItem.menuIcon) {
                spanClass += ` glyphicon glyphicon-${menuItem.menuIcon}`;
            }
            return (<div key={ menuIndex++ } className={ className } onClick={ this.onMenuItemClick.bind(this, menuItem) }>
                <span className={ spanClass }/>
                { ' ' + menuItem.text }
            </div>);
        });
        const divClass = classNames('panel', 'menu', {
            'bottom': this.props.isBottom,
            'booted': this.props.isBooted
        });

        return (
            <div className={ divClass }>
                { menuItems }
            </div>
        );
    }
}

export default CardMenu;
