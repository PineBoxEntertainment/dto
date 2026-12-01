import React from 'react';

interface Props { children?: React.ReactNode; link?: string; message?: React.ReactNode; multiLine?: boolean; noIcon?: boolean; title?: string; type?: 'warning' | 'info' | 'success' | 'error' }

class AlertPanel extends React.Component<Props> {
    static displayName = 'AlertPanel';
    render() {
        let icon = 'glyphicon';
        let alertClass = 'alert fade in';

        switch(this.props.type) {
            case 'warning':
                icon += ' glyphicon-warning-sign';
                alertClass += ' alert-warning';
                break;
            case 'error':
                icon += ' glyphicon-exclamation-sign';
                alertClass += ' alert-danger';
                break;
            case 'info':
                icon += ' glyphicon-info-sign';
                alertClass += ' alert-info';
                break;
            case 'success':
                icon += ' glyphicon-ok-sign';
                alertClass += ' alert-success';
                break;
        }

        if(this.props.multiLine) {
            alertClass += ' multiline';
        }

        return (<div className={ alertClass } role='alert'>
            { this.props.noIcon ? null : <span className={ icon } aria-hidden='true' /> }
            { this.props.title ? <span className='sr-only'>{ this.props.title }</span> : null }
            { this.props.message ? <span>&nbsp;{ this.props.message }</span> : null }
            { this.props.link ? <span>&nbsp;see <a href={ this.props.link }>link</a></span> : null }
            &nbsp;{ this.props.children }
        </div>);
    }
}

export default AlertPanel;
