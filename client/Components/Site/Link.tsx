import React from 'react';
import { connect } from '../../ReduxActions/connect';

import * as actions from '../../actions';

interface OwnProps { href: string; children?: React.ReactNode; className?: string }
const actionCreators = { navigate: actions.navigate };
type Props = OwnProps & import('../../ReduxActions/connect').BoundActions<typeof actionCreators>;
const mapStateToProps = () => ({});

class Link extends React.Component<Props> {
    static displayName = 'Link';
    constructor(props: Props) {
        super(props);

        this.onClick = this.onClick.bind(this);
    }

    onClick(event: React.MouseEvent<HTMLAnchorElement>) {
        event.preventDefault();
        this.props.navigate(this.props.href);
    }

    render() {
        return (<a className={ this.props.className } href={ this.props.href } onClick={ this.onClick }>{ this.props.children }</a>);
    }
}

export default connect<object, typeof actionCreators, OwnProps>(mapStateToProps, actionCreators)(Link);
