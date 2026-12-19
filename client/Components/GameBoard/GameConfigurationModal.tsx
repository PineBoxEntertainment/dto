import type {ConfigurationProps} from './GameConfiguration';
interface Props extends ConfigurationProps {id: string}
import React from 'react';

import GameConfiguration from './GameConfiguration';
import Modal from '../Site/Modal';

export class GameConfigurationModal extends React.Component<Props> {
    render() {
        return (
            <Modal id={ this.props.id } className='settings-popup row' bodyClassName='col-xs-12' title='Game Configuration'>
                <GameConfiguration
                    timerSettings={ this.props.timerSettings }
                    onTimerSettingToggle={ this.props.onTimerSettingToggle }
                    user={ this.props.user }
                />
            </Modal>);
    }
}

export default GameConfigurationModal;
