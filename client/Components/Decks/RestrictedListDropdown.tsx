import React from 'react';
import type { RestrictedList, UserDetails } from '../../contracts/data';
interface Props {
    currentRestrictedList?: RestrictedList; restrictedLists?: RestrictedList[]; user?: UserDetails;
    setCurrentRestrictedList?: (list?: RestrictedList) => void; onChange?: (list?: RestrictedList) => void;
}
export default class RestrictedListDropdown extends React.Component<Props, { value?: string }> {
    state = { value: this.props.currentRestrictedList?.name };
    componentDidMount() {
        this.ensureCurrent();
    }
    componentDidUpdate(previous: Props) {
        if(previous.restrictedLists !== this.props.restrictedLists || previous.currentRestrictedList !== this.props.currentRestrictedList || previous.user !== this.props.user) {
            this.ensureCurrent();
        }
    }
    private available() {
        return (this.props.restrictedLists || []).filter(list => !list.isPt || this.props.user?.permissions.isContributor);
    }
    private ensureCurrent() {
        const lists = this.available();
        const current = this.props.currentRestrictedList;
        const local = lists.find(list => list.name === this.state.value);
        const selected = local && this.resolve(local)?._id === current?._id ? local :
            lists.find(list => this.resolve(list)?._id === current?._id) || lists[0];
        if(!selected) {
            return;
        }
        if(!current || this.resolve(selected)?._id !== current._id) {
            this.choose(selected.name);
        } else if(this.state.value !== selected.name) {
            this.setState({ value: selected.name });
        }
    }
    private resolve(selected: RestrictedList) {
        return selected.useDefaultRestrictedList && selected.defaultRestrictedList
            ? this.props.restrictedLists?.find(list => list.name === selected.defaultRestrictedList) : selected;
    }
    private choose(name: string) {
        const selected = this.available().find(list => list.name === name);
        if(!selected) {
            return;
        }
        const list = this.resolve(selected);
        this.setState({ value: name });
        this.props.setCurrentRestrictedList?.(list); this.props.onChange?.(list);
    }
    render() {
        return <><label htmlFor='current-restricted-list'>Restricted List:</label>
            <select id='current-restricted-list' className='form-control' value={ this.state.value || '' }
                onChange={ event => this.choose(event.currentTarget.value) }>
                { this.available().map(list => <option key={ list._id } value={ list.name }>{ list.name }</option>) }
            </select></>;
    }
}
