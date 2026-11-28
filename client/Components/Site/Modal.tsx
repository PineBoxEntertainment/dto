import React from 'react';
import classNames from 'classnames';

interface Props { bodyClassName?: string; children?: React.ReactNode; className?: string; id?: string; title?: string }

class Modal extends React.Component<Props> {
    static displayName = 'Modal';
    render() {
        return (
            <div id={ this.props.id } className='modal fade' tabIndex={ -1 } role='dialog'>
                <div className='modal-dialog' role='document'>
                    <div className={ classNames('modal-content', this.props.className) } onClick={ e => e.stopPropagation() }>
                        <div className='modal-header'>
                            <button type='button' className='close' data-dismiss='modal' aria-label='Close'><span aria-hidden='true'>×</span></button>
                            <h4 className='modal-title'>{ this.props.title }</h4>
                        </div>
                        <div className={ classNames('modal-body', this.props.bodyClassName) }>
                            { this.props.children }
                        </div>
                    </div>
                </div>
            </div>);
    }
}

export default Modal;
