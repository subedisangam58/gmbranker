import {exportPDF} from '../../utils/exportPdf'
import {toast} from 'react-toastify'

export default function ExportPDF({data,filename}){
    return <button className="text-primary" onClick={()=>exportPDF(data,filename)
        .catch(()=>toast.error('Could not export PDF'))}>PDF</button>
}
