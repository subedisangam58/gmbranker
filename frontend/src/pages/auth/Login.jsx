import {useState} from 'react'
import {Link, useNavigate} from 'react-router-dom'
import {ArrowRight, Eye, EyeOff, LockKeyhole, Mail, UserRound} from 'lucide-react'
import {useAuth} from '../../hooks/useAuth'
import {toast} from 'react-toastify'

export default function Login({creating=false}){
    const [visible,show]=useState(false)
    const [busy,setBusy]=useState(false)
    const [error,setError]=useState('')
    const {login,register}=useAuth()
    const navigate=useNavigate()
    async function submit(event){
        event.preventDefault()
        if(busy)return
        const {email,password,full_name}=Object.fromEntries(new FormData(event.currentTarget))
        setBusy(true)
        setError('')
        try{
            if(creating){
                await register({email:email.trim(),password,full_name:full_name.trim()})
                toast.success('Account created. Sign in to start tracking.')
                navigate('/login')
            }else{
                await login(email.trim(),password)
                navigate('/')
            }
        }catch(err){
            const detail=err.response?.data?.detail
            setError(Array.isArray(detail)?detail[0]?.msg:detail||'Unable to connect. Check your connection and try again.')
        }finally{setBusy(false)}
    }
    return <form onSubmit={submit} key={creating} className="credentials">
        <h1>{creating?'Create your account':'Welcome back'}</h1>
        <p>{creating?'Start tracking your local search visibility.':'Sign in to your GMB Ranker account.'}</p>
        {creating && <label>Full name<span><UserRound/><input name="full_name" autoComplete="name" required maxLength={100} placeholder="Your full name"/></span></label>}
        <label>Email address<span><Mail/><input type="email" autoComplete="username" required name="email" placeholder="you@company.com"/></span></label>
        <div><label htmlFor="pass">Password</label>
            <div className="password-field"><LockKeyhole/>
                <input id="pass" name="password" placeholder={creating?'At least 6 characters':'Enter your password'} minLength={creating?6:1} type={visible?'text':'password'} required autoComplete={creating?'new-password':'current-password'}/>
                <button type="button" onClick={()=>show(!visible)} aria-label={visible?'Hide password':'Show password'}>{visible?<EyeOff/>:<Eye/>}</button>
            </div>
        </div>
        {error && <div className="error-message" role="alert">{error}</div>}
        <button className="action" disabled={busy}>{busy?'Please wait…':creating?'Create account':'Sign in'}<ArrowRight/></button>
        <div className="switch-auth">{creating?'Already have an account?':"Don’t have an account?"} <Link to={creating?'/login':'/register'}>{creating?'Sign in':'Create account'}</Link></div>
    </form>
}
