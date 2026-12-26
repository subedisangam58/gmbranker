import {exportExcel} from '../../utils/exportExcel'
import {toast} from 'react-toastify'

export default function ExportExcel({data,filename}){
    return <button className="text-primary" onClick={()=>exportExcel(data,filename)
        .catch(()=>toast.error('Could not export Excel'))}>Excel</button>
}
