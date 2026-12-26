// Load the production bundle against deterministic local fixtures with no external tiles or APIs.
import {createServer} from 'node:http'
import {readFileSync, mkdtempSync, rmSync} from 'node:fs'
import {tmpdir} from 'node:os'
import {join, extname} from 'node:path'
import {spawn} from 'node:child_process'
import {once} from 'node:events'
import process from 'node:process'
import assert from 'node:assert/strict'

const checks = [['/','Keyword performance'],['/ranking','Nearby fixture'],['/keywords','Monthly searches'],
    ['/competitors','Grid visibility by scan'],['/reports','Generate report'],['/settings','Save settings'],
    ['/predictions','Three dates required'],['/profile','Delete account'],['/business','Refresh from Google']]
const today = new Date().toISOString().slice(0,10)
const fixtures = {
    '/auth/me':{id:1,email:'test@example.com',full_name:'Test'},
    '/businesses/':[{id:1,lat:27,lng:85,name:'Fixture',categories:['restaurant']}],
    '/keywords/business/1':[{text:'Test keyword',id:1,created_at:today}],
    '/rankings/nearby/1':[{rank:3,place_id:'fixture',name:'Nearby fixture',lat:27.01,lng:85,distance:1.11}],
    '/rankings/business/1':[null,4].map((rank,i)=>({id:i+1,rank,rank_date:today,lat:27+i/100,lng:85,
        visibility_score:rank?0.7:0,keyword_id:1,business_id:1,scan_id:1})),
    '/predictions/business/1/keyword/1':{message:'Three dates required'},
    '/settings':{radius:5,step:1,cap:1000}
}
const harness = `<script>
localStorage.setItem('token','fixture')
const open=XMLHttpRequest.prototype.open
XMLHttpRequest.prototype.open=function(method,url,...args){
  const path=new URL(url,location.href).pathname.replace(/^\\/api\\//,'/')
  return open.call(this,method,'/mock'+path,...args)
}
const pages=${JSON.stringify(checks)}
let index=0
const errors=[]
window.onerror=msg=>errors.push(String(msg))
window.onunhandledrejection=e=>errors.push(String(e.reason))
setInterval(()=>{
    if(index>=pages.length)return
    if(!document.body.innerText.includes(pages[index][1]))return
    if(window.innerWidth!==${Number(process.argv[2]||1440)})errors.push('wrong viewport '+innerWidth)
    if(document.documentElement.scrollWidth>window.innerWidth+1)errors.push(pages[index][0]+' overflow '+document.documentElement.scrollWidth+' vs '+window.innerWidth)
    index++
    if(index===pages.length){
        parent.document.body.dataset.result=errors.length?errors.join(' | '):'passed'
        return
    }
    history.pushState(null,'',pages[index][0])
    dispatchEvent(new PopStateEvent('popstate'))
},120)
</script>`
const server=createServer((req,res)=>{
    res.setHeader('Content-Security-Policy',"connect-src 'self'; img-src 'self' data:")
    const path=new URL(req.url,'http://localhost').pathname
    if(path==='/viewport'){
        res.setHeader('Content-Type','text/html')
        return res.end(`<!doctype html><body style="margin:0"><iframe style="border:0" width="${process.argv[2]||1440}" height="${960}" src="/${''}"></iframe></body>`.replace(' ">', '">'))
    }
    if(path.startsWith('/mock/')){
        res.setHeader('Content-Type','application/json')
        return res.end(JSON.stringify(fixtures[path.slice(5)]??[]))
    }
    if(path==='/favicon.svg'){res.setHeader('Content-Type','image/svg+xml');return res.end(readFileSync('dist/favicon.svg'))}
    if(/^\/assets\/[\w.-]+$/.test(path)){
        res.setHeader('Content-Type',extname(path)==='.js'?'text/javascript':'text/css')
        return res.end(readFileSync('dist'+path))
    }
    res.setHeader('Content-Type','text/html')
    res.end(readFileSync('dist/index.html','utf8').replace('<head>','<head>'+harness))
})
server.listen(0,'127.0.0.1')
await once(server,'listening')
const profile=mkdtempSync(join(tmpdir(),'gbr-browser-'))
try{
    const browser=spawn(process.env.BROWSER_BIN || 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
        ['--headless','--window-size='+(process.argv[2]||'1440')+',960','--no-first-run','--disable-background-networking','--disable-extensions',
        '--user-data-dir='+profile,'--dump-dom','--virtual-time-budget=12000','http://127.0.0.1:'+server.address().port+'/viewport'],
        {windowsHide:true,timeout:45000})
    let output='',errors=''
    browser.stdout.on('data',d=>output+=d)
    browser.stderr.on('data',d=>errors+=d)
    const [status]=await once(browser,'close')
    assert.equal(status,0,errors.slice(-500))
    assert.ok(output.includes('data-result="passed"'),(output.match(/data-result="[^"]+"/)?.[0]||'')+
        output.split('<body').at(-1).replace(/<[^>]+>/g,' ').slice(0,700))
    console.log('Passed at '+(process.argv[2]||1440)+'px',checks.length,'authenticated route checks')
}finally{
    server.close()
    rmSync(profile,{recursive:true,force:true,maxRetries:5,retryDelay:300})
}
