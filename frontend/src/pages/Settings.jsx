import {useState, useEffect} from 'react'
import {api} from '../services/api'
import {useTheme} from '../context/contexts'
import {toast} from 'react-toastify'

export default function Settings() {
    const [prefs, set] = useState(null)
    const {theme, toggleTheme} = useTheme()
    useEffect(() => {
        api.get('/settings').then(r => set(r.data)).catch(() => toast.error('Could not load settings'))
    }, [])
    if (!prefs) return <p>Loading settings…</p>
    const save = async event => {
        event.preventDefault()
        try {
            set((await api.put('/settings',prefs)).data)
            toast.success('Settings saved')
        } catch { toast.error('Could not save settings') }
    }
    let points=0
    if(prefs.step>=1 && prefs.radius<=10){
        const size=Math.floor(prefs.radius/prefs.step)
        for(let i=-size;i<=size;i++)for(let j=-size;j<=size;j++){
            if(Math.hypot(i,j)*prefs.step<=prefs.radius) points++
        }
    }
    return <form onSubmit={save} className="form-stack preferences">
        <div className="heading"><div><h1>Settings</h1><p>Personalize your workspace and control search usage.</p></div></div>
        <section className="panel">
            <h2>Default scan grid</h2>
            <p>Applies to businesses without a custom grid. A wider radius or smaller spacing uses more searches.</p>
            <div className="grid-inputs">
                {['radius','step'].map(key => <label key={key}>{key === 'radius' ? 'Radius' : 'Grid spacing'} (km)
                <input type="number" required min="1" max={key==='radius'?10:5}
                    value={prefs[key]||''} onChange={e=>set({...prefs,[key]:Number(e.target.value)})}/></label>)}
            </div>
            <div className="summary-stat"><strong>{points||'—'}</strong> searches per keyword · {prefs.cap} maximum per scan before retries</div>
        </section>
        <section className="panel">
            <h2>Schedules and alerts</h2>
            {!prefs.mail && <p>Set up SMTP and verify your email in Profile to receive alerts.</p>}
            {[['dailyScan','Scan every business daily','Runs at 01:00 UTC and uses search credits.',prefs.scheduled],
              ['emailNotifications','Email visibility changes','Get an email when your visibility score changes.',prefs.mail],
              ['weeklyReport','Weekly summary','Delivered on Mondays at 04:00 UTC.',prefs.mail && prefs.scheduled]].map(([key,label,desc,enabled])=>
              <label className="option" key={key}><span><b>{label}</b><small>{desc} {!enabled && 'Server setup required.'}</small></span>
              <input type="checkbox" disabled={!enabled && !prefs[key]} checked={Boolean(prefs[key])}
                onChange={e=>set({...prefs,[key]:e.target.checked})}/></label>)}
        </section>
        <section className="panel panel-head"><h2>Appearance</h2><button type="button" onClick={toggleTheme}>Switch to {theme==='light'?'dark':'light'} theme</button></section>
        <button type="submit">Save settings</button>
    </form>
}
