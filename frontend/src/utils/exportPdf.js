export async function exportPDF(data, filename='report.pdf'){
    const {default:jsPDF}=await import('jspdf')
    const {default:autoTable}=await import('jspdf-autotable')
    const doc=new jsPDF()
    doc.text('Business ranking report',14,22)
    autoTable(doc,{head:[['Metric','Value']],startY:30,body:Object.entries(data).map(([key,value])=>
        [key,typeof value==='object'?JSON.stringify(value,null,2):String(value)])})
    doc.save(filename)
}
