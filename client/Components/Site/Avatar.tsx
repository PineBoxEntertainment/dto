import React from 'react';
import classNames from 'classnames';

interface Props { float?: boolean; username?: string }

class Avatar extends React.Component<Props> {
    static displayName = 'Avatar';
    render() {
        const className = classNames('gravatar', {
            'pull-left': this.props.float
        });

        if(!this.props.username) {
            return null;
        }

        return (<img className={ className } src={ `/img/avatar/${this.props.username}.png` } />);
    }
}

export default Avatar;
