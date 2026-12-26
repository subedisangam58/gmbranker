// Orthographic blocks with reusable building faces and window strips.
const blocks = []
for (let row=-5;row<=5;row++) {
    for(let col=-5;col<=5;col++){
        const x=360+(col-row)*99, y=390+(row+col)*52
        if(x < -120 || x > 840 || y < -30 || y > 780) continue
        const seed=(row+7)*29+(col+8)*71+row*col*13
        blocks.push({x,y,seed})
    }
}
blocks.sort((a,b)=>a.y-b.y)

function Tower({n}){
    const height=[16,26,36,55,85,118][n]
    return <g>
        <path d={`M-37 0V-${height}l37 -19 37 19V0L0 19Z`} fill="#243958" stroke="#536988" strokeWidth=".7"/>
        <path d={`M0 19v-${height}l37 -19V0Z`} fill="#14243e"/>
        <g transform={`translate(0 -${height})`}>
            <path d="M-37 0 0 -19 37 0 0 19Z" fill="#405573" stroke="#7084a1" strokeWidth=".9"/>
            <path d="M-31 0 0 -16 31 0 0 16Z" fill="#304661" stroke="#536b89"/>
            <path d="M-15 -2 -3 -8 10 -1 -2 5Z" fill="#516985"/>
            <path d="M-15 -2v5l13 7V5Z" fill="#253854"/><path d="M-2 5v5l12 -6V-1Z" fill="#17283f"/>
            {Array.from({length:Math.floor(height/10)},(_,i)=><g key={i} transform={`translate(0 ${i*10+5})`}>
                <path d="M-32 0l27 14M5 14 32 0" stroke="#657b98" strokeWidth="3" strokeDasharray="4 3" opacity=".64"/>
                {(n+i)%3===1 && <path d={i%2?'M5 14l11 -6':'M-26 3l10 5'} stroke="#ffc192" strokeWidth="3" strokeDasharray="4 3"/>}
            </g>)}
        </g>
    </g>
}

export default function City(){
    return <svg className="city" focusable="false" viewBox="0 0 720 730" aria-hidden="true" preserveAspectRatio="xMidYMid slice">
        <defs>
            <radialGradient id="haze"><stop stopColor="#253f66"/><stop offset="1" stopColor="#101c33"/></radialGradient>
            <radialGradient id="beacon"><stop stopColor="#ff7f53" stopOpacity=".95"/><stop offset="1" stopColor="#fa4c27" stopOpacity="0"/></radialGradient>
            <linearGradient id="enamel" x2=".8" y2="1"><stop stopColor="#ff9766"/><stop offset=".47" stopColor="#ff5837"/><stop offset="1" stopColor="#e33320"/></linearGradient>
            <linearGradient id="fog" x2="0" y2="1"><stop stopColor="#0e192e" stopOpacity=".98"/><stop offset=".33" stopColor="#101c32" stopOpacity=".1"/><stop offset=".57" stopColor="#101c32" stopOpacity=".03"/><stop offset="1" stopColor="#0e192e"/></linearGradient>
            {Array.from({length:6},(_,n)=><g key={n} id={'b'+n}><Tower n={n}/></g>)}
            <g id="plot">
                <path d="M-84 0 0 -44 84 0 0 44Z" fill="#1a3049" stroke="#607997"/>
                <path d="M-99 0 0 -52 99 0" fill="none" stroke="#93a5bc" strokeWidth=".9" strokeDasharray="6 5"/>
            </g>
        </defs>
        <rect width="720" height="730" fill="url(#haze)"/>
        {blocks.map(({x,y})=><use key={x+'-'+y} href="#plot" x={x} y={y}/>)}
        {blocks.map(({x,y,seed})=><g key={x+'-'+y} transform={`translate(${x} ${y})`}>
            {!(Math.abs(x-360)<105 && Math.abs(y-390)<60) &&
                [[0,-20],[-40,0],[40,0],[0,21]].map(([u,v],i)=>{
                    const h=(seed*(i+2)+i*19)%13
                    const level=h>8? h-7 : h>5?0:h
                    return <use key={i} x={u} y={v} href={'#b'+(Math.abs(x-360)<190?level%3:level)}/>
                })}
        </g>)}
        <rect width="720" height="730" fill="url(#fog)"/>
        <g transform="translate(360 390) scale(1 .525)">
            <circle r="235" fill="url(#beacon)" opacity=".58"/>
            {[54,98,158,238].map((r,i)=><circle key={r} r={r} stroke="#ff815a" strokeWidth={2.8-i*.42} opacity={1-i*.21} fill="none"/>)}
            <circle r="32" fill="#ff562a"/><circle r="20" fill="#ffbd86"/>
        </g>
        <g className="map-pin">
            <circle cx="360" cy="255" r="155" fill="url(#beacon)" opacity=".38"/>
            <path d="M360 386C334 357 276 298 276 244a84 84 0 0 1 168 0c0 54-58 113-84 142Z" fill="#a22b26" transform="translate(6 2)"/>
            <path d="M360 386C334 357 276 298 276 244a84 84 0 0 1 168 0c0 54-58 113-84 142Z" fill="url(#enamel)" stroke="#ffb18c" strokeWidth="2"/>
            <path d="M329 267v-24m31 24v-47m31 47v-68" fill="none" stroke="#fffaf5" strokeWidth="17" strokeLinecap="round"/>
        </g>
        {[[130,315,'#3'],[564,242,'#2'],[530,490,'#5']].map(([x,y,num])=><g key={num} transform={`translate(${x} ${y})`}>
            <path d="M0 0V-41" stroke="#ecf7ff" strokeDasharray="3 3"/>
            <circle r="11" fill="#78dfc1" opacity=".24"/><circle r="5" fill="#63e6c1" stroke="#fff"/>
            <rect x="-25" y="-70" width="50" height="34" rx="17" fill="#14293d" stroke="#79d7c1"/>
            <text textAnchor="middle" y="-47" fontSize="17" fontWeight="700" fill="#8af7d8">{num}</text>
        </g>)}
    </svg>
}
