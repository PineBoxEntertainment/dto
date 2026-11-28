import type { RootState } from '../../reducers';
import type { BoundActions } from '../../ReduxActions/connect';
import TimedComponent from '../../Components/Site/TimedComponent';
import React from 'react';
import { connect } from '../../ReduxActions/connect';

import * as actions from '../../actions';
import EventEditor from './EventEditor';
import AlertPanel from '../../Components/Site/AlertPanel';

type OwnProps = { eventId?: string };
type Props = ReturnType<typeof mapStateToProps> & BoundActions<typeof actions> & OwnProps;
type State = object;
class EditEvent extends TimedComponent<Props, State> {
    static displayName = 'EditEvent';
    componentDidMount() {
        const {loadEventEditor, eventId} = this.props;

        loadEventEditor(eventId);
        this.props.loadEvents();
    }

    componentDidUpdate(previous: Props) {
        if(!this.isActivePage) {
            return;
        }
        const newProps = this.props;
        if(newProps.eventSaved && !previous.eventSaved) {
            newProps.loadEvents();
            newProps.navigate('/events');
        }
    }

    render() {
        const { apiState, cards, eventId, events, navigate, packs, saveEvent } = this.props;

        if(this.props.eventsError) {
            return <AlertPanel type='error' message={ this.props.eventsError } />;
        }
        if(!cards || !packs || this.props.eventsLoading || (eventId && !this.props.eventsLoaded)) {
            return <div>Please wait while loading from the server...</div>;
        }
        if(eventId && !events.some(event => event._id === eventId)) {
            return <AlertPanel type='error' message='The specified event was not found' />;
        }

        return (
            <EventEditor key={ eventId || 'new' } { ...{
                apiState,
                cards,
                event: events.find(event => event._id === eventId),
                navigate,
                packs,
                onEventSave: saveEvent
            } } />
        );
    }
}

function mapStateToProps(state: RootState) {
    return {
        apiState: state.api.SAVE_EVENT,
        cards: state.cards.cards,
        events: state.events.events,
        eventSaved: state.events.eventSaved,
        eventsLoading: state.api.REQUEST_EVENTS?.loading,
        eventsLoaded: state.api.REQUEST_EVENTS?.success,
        eventsError: state.api.REQUEST_EVENTS?.success === false ? state.api.REQUEST_EVENTS.message : undefined,
        packs: state.cards.packs
    };
}

export default connect<ReturnType<typeof mapStateToProps>, typeof actions, OwnProps>(mapStateToProps, actions)(EditEvent);
