import React from 'react';
import $ from 'jquery';
import ReactDOMServer from 'react-dom/server';
interface Props { children: React.ReactElement; show?: boolean; status?: string }
export default class StatusPopOver extends React.Component<Props> {
    private element = React.createRef<HTMLSpanElement>();
    private showing = false;
    componentDidMount() {
        this.update();
    }
    componentDidUpdate() {
        this.update();
    }
    componentWillUnmount() {
        if(this.element.current && this.showing) {
            $(this.element.current).popover('destroy');
        }
    }
    private update() {
        if(!this.element.current || !!this.props.show === this.showing) {
            return;
        }
        $(this.element.current).popover(this.props.show ? undefined : 'destroy');
        this.showing = !!this.props.show;
    }
    render() {
        return <span ref={ this.element } data-trigger='hover' data-html='true' data-toggle='popover'
            data-content={ ReactDOMServer.renderToString(this.props.children) }>{ this.props.status }</span>;
    }
}
