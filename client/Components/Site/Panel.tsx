import React from 'react';
import classNames from 'classnames';

interface Props { children?: React.ReactNode; className?: string; title?: React.ReactNode; type?: 'danger' | 'success' | 'warning' | 'info' | 'default' | 'primary' | 'tertiary' }

class Panel extends React.Component<Props> {
    static displayName = 'Panel';
    static defaultProps = { type: 'primary' as const };
    render() {
        return (
            <div className={ classNames('panel', `panel-${this.props.type}`, this.props.className) }>
                { this.props.title &&
                    <div className='panel-heading'>
                        { this.props.title }
                    </div>
                }
                <div className='panel-body'>
                    { this.props.children }
                </div>
            </div>);
    }
}

export default Panel;

