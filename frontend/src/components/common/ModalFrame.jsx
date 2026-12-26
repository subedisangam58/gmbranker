import {Dialog, DialogBackdrop, DialogPanel, DialogTitle} from '@headlessui/react'
import {X} from 'lucide-react'

export default function ModalFrame({title,children,onClose,wide=false}){
    return <Dialog className="modal-frame" open onClose={onClose}>
        <DialogBackdrop className="veil"/>
        <div className="modal-scroll">
            <DialogPanel className={'page modal-box '+(wide?'wide':'')}>
                <div className="panel-head modal-title">
                    <DialogTitle>{title}</DialogTitle>
                    <button aria-label="Close dialog" type="button" onClick={onClose}><X/></button>
                </div>
                {children}
            </DialogPanel>
        </div>
    </Dialog>
}
