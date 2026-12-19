import type { RootState } from '../../reducers';
import type { BoundActions } from '../../ReduxActions/connect';
import TimedComponent from '../../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../../ReduxActions/connect';

import Panel from '../../Components/Site/Panel';
import * as actions from '../../actions';

type OwnProps = object;
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = { currentRequest: string };
class EventsAdmin extends TimedComponent<Props, State> {
    static displayName = 'EventsAdmin';
    constructor(props: Props) {
        super(props);

        this.state = {
            currentRequest: 'REQUEST_EVENTS'
        };
    }

    componentDidMount() {
        this.props.loadEvents();
    }

    handleDeleteClick(id: string) {
        this.setState({ currentRequest: 'DELETE_EVENT' });
        this.props.deleteEvent(id);
    }

    render() {
        if(this.props.apiState && this.props.apiState.loading) {
            return <div>Loading events, please wait...</div>;
        }

        const { events, navigate } = this.props;

        return (
            <div className='col-xs-12'>
                <Panel title='Events administration'>
                    <a className='btn btn-primary' onClick={ () => navigate('/events/add') }>Add event</a>
                    <table className='table table-striped'>
                        <thead>
                            <tr>
                                <th className='col-sm-2'>Event</th>
                                <th className='col-sm-2'>Action</th>
                            </tr>
                        </thead>
                        <tbody>
                            { events.map(event => (
                                <tr key={ event._id }>
                                    <td>{ event.name }</td>
                                    <td>
                                        <button className='btn btn-primary' onClick={ () => navigate(`/events/${event._id}`) }>Edit</button>
                                        <button className='btn btn-danger' onClick={ () => this.handleDeleteClick(event._id) }>Delete</button>
                                    </td>
                                </tr>
                            )) }
                        </tbody>
                    </table>
                </Panel>
            </div>);
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiState: state.api.REQUEST_EVENTS,
        events: state.events.events
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(EventsAdmin);
