import React from 'react';
import Raven from 'raven-js';

interface Props { children?: React.ReactNode; errorPath?: string; message?: string; navigate?: (path: string) => void }
interface State { error: unknown; errorPath?: string }
class ErrorBoundary extends React.Component<Props, State> {
    static displayName = 'ErrorBoundary';
    constructor(props: Props) {
        super(props);

        this.state = {
            error: null,
            errorPath: props.errorPath
        };

        this.onReturnClick = this.onReturnClick.bind(this);
    }

    componentDidUpdate(previous: Props) {
        if(previous.errorPath !== this.props.errorPath) {
            this.setState({ error: null, errorPath: this.props.errorPath });
        }
    }

    componentDidCatch(error: Error, info: React.ErrorInfo) {
        this.setState({ error });

        Raven.captureException(error, { extra: info });
    }

    onReturnClick(event: React.MouseEvent<HTMLAnchorElement>) {
        event.preventDefault();
        event.stopPropagation();

        this.setState({error: null});
        this.props.navigate?.('/');
    }

    render() {
        if(this.state.error) {
            return (<div
                className='alert alert-danger'
                onClick={ () => Raven.lastEventId() && Raven.showReportDialog() }>
                <p>{ this.props.message }</p>
                <p>There error has been logged, please click anywhere in this red box to fill out a more detailed report.</p>

                { this.props.navigate &&
                    <p>Click <a href='#' onClick={ this.onReturnClick }>here</a> to clear the error and return to the home page</p> }
            </div>);
        }

        return this.props.children;
    }
}

export default ErrorBoundary;
