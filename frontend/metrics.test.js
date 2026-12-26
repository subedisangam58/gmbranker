import test from 'node:test'
import assert from 'node:assert/strict'
import {daily,avg} from './src/utils/metrics.js'

test('missing ranks are excluded from mean position',()=>{
    assert.equal(avg([1,null,3]),2)
    assert.equal(avg([null]),null)
})
test('latest scan per day and keyword contributes to coverage',()=>{
    const rows=[[3,1,2],[3,1,null],[2,1,5],[1,2,4]].map(([scan_id,keyword_id,rank])=>
        ({rank_date:'2026-01-01',scan_id,keyword_id,rank}))
    const [day]=daily(rows)
    assert.equal(day.rank,3)
    assert.equal(day.coverage,0.67)
})
