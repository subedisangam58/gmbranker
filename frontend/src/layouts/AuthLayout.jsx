import {Outlet} from 'react-router-dom'
import Brand from '../components/common/Brand'
import City from '../components/common/City'
import {ArrowLeft, ArrowRight} from 'lucide-react'
import {useState} from 'react'

const stories=[
    ['See where you stand.', 'Track your Google Maps rankings across neighborhoods, one keyword at a time.'],
    ['Find gaps in your coverage.', 'Compare nearby businesses and see where customers are more likely to find you.'],
    ['Follow your progress.', 'Turn daily scans into ranking trends and reports you can share.']
]
export default function AuthLayout(){
    const [index,setIndex]=useState(0)
    return <main className="auth-shell">
        <section className="auth-side">
            <Brand/>
            <div className="auth-form"><Outlet/></div>
            <small>© {new Date().getFullYear()} GMB Ranker</small>
        </section>
        <aside className={'atlas slide-'+index} aria-label="Product overview">
            <City/>
            <div className="story">
                <div key={index} aria-live="polite"><h2>{stories[index][0]}</h2><p>{stories[index][1]}</p></div>
                <div className="story-controls">
                    <div className="progress-dots" aria-hidden="true">{stories.map(([name],i)=><i key={name} className={index===i?'current':''}/>)}</div>
                    <button aria-label="Previous feature" onClick={()=>setIndex((index+2)%3)}><ArrowLeft/></button>
                    <button aria-label="Next feature" onClick={()=>setIndex((index+1)%3)}><ArrowRight/></button>
                </div>
            </div>
        </aside>
    </main>
}
