import ModalFrame from '../common/ModalFrame'
import BusinessProfile from './BusinessProfile'

export default function BusinessDetails({business,isOpen,onClose}){
    if(!business || !isOpen)return null
    return <ModalFrame title={business.name} onClose={onClose} wide>
        <BusinessProfile business={business}/>
    </ModalFrame>
}
