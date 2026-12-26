export async function exportExcel(data, filename='report.xlsx'){
    const XLSX=await import('xlsx')
    const sheet=XLSX.utils.json_to_sheet(Object.entries(data).map(([Metric,value])=>({
        Metric, Value:typeof value==='object'?JSON.stringify(value):value
    })))
    const book=XLSX.utils.book_new()
    XLSX.utils.book_append_sheet(book,sheet,'Report')
    XLSX.writeFile(book,filename)
}
