export const avg = values => {
    const valid = values.filter(Number.isFinite)
    return valid.length ? Number((valid.reduce((sum,n)=>sum+n,0)/valid.length).toFixed(2)) : null
}

// Results arrive newest first. Retain one scan per keyword per observed date.
export function daily(rows) {
    const days = {}
    for (const row of rows) {
        const group = days[row.rank_date] ??= {}
        const points = group[row.keyword_id] ??= []
        if (!points.length || points[0].scan_id === row.scan_id) points.push(row)
    }
    return Object.entries(days).sort(([a],[b])=>a.localeCompare(b)).map(([day,groups])=>{
        const points = Object.values(groups).flat()
        return {day, points, rank:avg(points.map(p=>p.rank)),
            coverage:avg(points.map(p=>Number(p.rank!=null))), visibility:avg(points.map(p=>p.visibility_score))}
    })
}
