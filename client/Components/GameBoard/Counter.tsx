interface Props { name: string; value?: number; icon?: string; shortName?: string; fade?: boolean; cancel?: boolean }
import React from 'react';
import classNames from 'classnames';

class Counter extends React.Component<Props> {
    render() {
        const className = classNames('counter', `${this.props.name}-token`, {
            'cancel': this.props.cancel,
            'fade-out': this.props.fade
        });

        if(this.props.icon) {
            return <div key={ this.props.icon } className={ classNames(className, 'thronesicon', `thronesicon-${this.props.icon}`) } />;
        }

        return (<div key={ this.props.name } className={ className }>
            { this.props.shortName ? <span>{ this.props.shortName }</span> : null }
            <span>{ this.props.value }</span>
        </div>);
    }
}

export default Counter;
