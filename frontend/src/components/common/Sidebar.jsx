import { NavLink } from 'react-router-dom'
import {LayoutDashboard, Store, Tags, ScanLine, UsersRound, Files, ChartSpline, Settings2, LogOut, X} from 'lucide-react'
import Brand from './Brand'
import {useAuth} from '../../hooks/useAuth'

const links = [
    ['Dashboard','/',LayoutDashboard],['Businesses','/business',Store],['Keywords','/keywords',Tags],
    ['Rankings','/ranking',ScanLine],['Competitors','/competitors',UsersRound],
    ['Predictions','/predictions',ChartSpline],['Reports','/reports',Files]
]
export default function Sidebar({close}){
    const {logout}=useAuth()
    return <div className="rail">
        <div className="rail-head"><Brand/>{close&&<button aria-label="Close menu" onClick={close}><X/></button>}</div>
        <nav aria-label="Main">
            {links.map(([label,url,Icon],i)=><div key={url}>
                {(i===0||i===3)&&<div className="eyebrow">{i?'Insights':'Workspace'}</div>}
                <NavLink to={url} onClick={close}><Icon/>{label}</NavLink>
            </div>)}
        </nav>
        <div className="rail-bottom">
            <NavLink to="/settings" onClick={close}><Settings2/>Settings</NavLink>
            <button onClick={logout} title="Sign out on all devices"><LogOut/>Sign out</button>
        </div>
    </div>
}
