import {Outlet,useLocation,Link} from 'react-router-dom'
import {useState, useEffect} from 'react'
import {Dialog,DialogPanel,DialogBackdrop} from '@headlessui/react'
import {Plus} from 'lucide-react'
import {useBusiness} from '../hooks/useBusiness'
import Navbar from '../components/common/Navbar'
import Sidebar from '../components/common/Sidebar'
import City from '../components/common/City'

export default function DashboardLayout(){
    const [menu,show]=useState(false)
    const {pathname}=useLocation()
    const {selectedBusiness,loading}=useBusiness()
    const requiresBusiness=!['/business','/profile','/settings'].includes(pathname)
    useEffect(()=>{
        window.scrollTo(0,0)
        document.title=(pathname==='/'?'Dashboard':pathname.slice(1,2).toUpperCase()+pathname.slice(2))+' · GMB Ranker'
    },[pathname])
    return <div className="workspace">
        <a href="#workspace" className="skip">Skip to content</a>
        <aside className="sidebar"><Sidebar/></aside>
        <Dialog className="mobile-nav" aria-label="Navigation" open={menu} onClose={()=>show(false)}>
            <DialogBackdrop className="veil"/><DialogPanel className="drawer"><Sidebar close={()=>show(false)}/></DialogPanel>
        </Dialog>
        <Navbar open={()=>show(true)}/>
        <main id="workspace" tabIndex={-1} key={pathname} className={'page '+(pathname.slice(1)||'overview')}>
            {requiresBusiness && !selectedBusiness ? loading?<p role="status">Loading workspace…</p>:<section className="first-use">
                <div><span className="eyebrow">Getting started</span><h1>Track your first business</h1>
                <p>Add a Google Maps listing, choose the keywords your customers use, and run a local scan.</p>
                <Link className="action" to="/business"><Plus/>Add a business</Link></div><City/>
            </section>:<Outlet/>}
        </main>
    </div>
}
