interface Props { children?: React.ReactNode }
type State = { expanded: boolean };
import React from 'react';
import { CSSTransitionGroup } from 'react-transition-group';

class SideBar extends React.Component<Props, State> {
    constructor(props: Props) {
        super(props);

        this.state = {
            expanded: false
        };

        this.onBurgerClick = this.onBurgerClick.bind(this);
    }

    onBurgerClick(event: React.MouseEvent<HTMLAnchorElement>) {
        event.preventDefault();
        this.setState({ expanded: !this.state.expanded });
    }

    render() {
        const component = this.state.expanded ? (
            <div className='sidebar expanded' key='sidebar-expanded'>
                <div>
                    <a href='#' className='btn pull-right' onClick={ this.onBurgerClick }>
                        <span className='glyphicon glyphicon-remove' />
                    </a>
                    { this.props.children }
                </div>
            </div>) :
            (<div className='sidebar collapsed' key='sidebar'>
                <div>
                    <a href='#' className='btn' onClick={ this.onBurgerClick }>
                        <span className='glyphicon glyphicon-menu-hamburger' />
                    </a>
                </div>
            </div>);

        return (<CSSTransitionGroup transitionName='sidebar' transitionEnterTimeout={ 500 } transitionLeaveTimeout={ 500 }>
            { component }
        </CSSTransitionGroup>);
    }
}

export default SideBar;
