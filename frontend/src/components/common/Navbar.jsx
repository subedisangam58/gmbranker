import {Link} from 'react-router-dom'
import {Menu, Moon, Sun, MapPin, ChevronDown, Plus} from 'lucide-react'
import {useBusiness} from '../../hooks/useBusiness'
import {useAuth} from '../../hooks/useAuth'
import {useTheme} from '../../context/contexts'

export default function Navbar({open}){
    const {businesses, selectedBusiness, setSelectedBusiness, loading}=useBusiness()
    const {user}=useAuth()
    const {theme,toggleTheme}=useTheme()
    const name=user.full_name || user.email
    return <header className="topbar">
        <button className="hamburger" onClick={open} aria-label="Open menu"><Menu/></button>
        {selectedBusiness ? <label className="place-picker">
            <MapPin/><span>{selectedBusiness.name}</span><ChevronDown/>
            <select aria-label="Current business" value={selectedBusiness.id} onChange={e=>setSelectedBusiness(businesses.find(b=>b.id===+e.target.value))}>
                {businesses.map(b=><option key={b.id} value={b.id}>{b.name}</option>)}
            </select>
        </label>:<Link className="place-picker" to="/business"><Plus/>{loading?'Loading…':'Add business'}</Link>}
        <button className="theme-button" onClick={toggleTheme} aria-label={theme==='light'?'Use dark theme':'Use light theme'}>{theme==='light'?<Moon/>:<Sun/>}</button>
        <Link className="identity" to="/profile" aria-label={'Profile for '+name}>
            <b>{name.trim().split(/\s+/).slice(0,2).map(n=>n[0]).join('').toUpperCase()}</b><span>{name}</span>
        </Link>
    </header>
}
