import { useState } from 'react'
import { useAuth } from '../hooks/useAuth'
import { api } from '../services/api'
import { Card } from '../components/common/Card'
import Button from '../components/common/Button'
import { toast } from 'react-toastify'

const Profile = () => {
    const { user, setUser, logout } = useAuth()
    const [formData, setFormData] = useState({
        full_name: user?.full_name || '',
        email: user?.email || '',
        current_password: '',
        new_password: '',
        confirm_password: '',
    })
    const [loading, setLoading] = useState(false)



    const handleChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value })
    }

    const handleUpdateProfile = async (e) => {
        e.preventDefault()
        setLoading(true)
        try {
            const {data} = await api.put('/auth/me', { full_name: formData.full_name, email: formData.email })
            setUser(data)
            toast.success('Profile updated successfully!')
        } catch {
            toast.error('Failed to update profile')
        } finally {
            setLoading(false)
        }
    }

    const handleChangePassword = async (e) => {
        e.preventDefault()
        if (formData.new_password !== formData.confirm_password) {
            toast.error('Passwords do not match')
            return
        }
        setLoading(true)
        try {
            await api.put('/auth/change-password', { current_password: formData.current_password, new_password: formData.new_password })
            logout(false)
            toast.success('Password changed. Sign in again.')
            setFormData(prev => ({ ...prev, current_password: '', new_password: '', confirm_password: '' }))
        } catch (error) {
            toast.error(error.response?.status === 400 ? 'Incorrect current password' : 'Use at least 8 characters and at most 72 bytes')
        } finally {
            setLoading(false)
        }
    }

    return (
        <div className="form-stack">
            <div className="heading"><div><h1>Profile</h1><p>Manage your sign-in details and email verification.</p></div></div>

            <Card className="p-6">
                {user.verified ? <p>Email verified</p> : <>
                    <button className="text-primary" onClick={async()=>{
                        try { await api.post('/auth/verification'); toast.success('Check your email for a code') }
                        catch(error){ toast.error(error.response?.data?.detail || 'Email unavailable') }
                    }}>Send verification code</button>
                    <form className="flex flex-wrap gap-3 mt-3" onSubmit={async event=>{
                        event.preventDefault()
                        const code=new FormData(event.currentTarget).get('code')
                        try {setUser((await api.post('/auth/verify',{code})).data)}
                        catch {toast.error('Invalid or expired code')}
                    }}>
                        <input name="code" aria-label="Email verification code" className="border p-2" required placeholder="Email verification code"/>
                        <button>Verify email</button>
                    </form>
                </>}
            </Card>
            <Card className="p-6">
                <h2 className="text-lg font-semibold mb-4">Personal Information</h2>
                <form onSubmit={handleUpdateProfile} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700" htmlFor="profile-full_name">Full Name</label>
                        <input id="profile-full_name" type="text" name="full_name"
                            value={formData.full_name}
                            onChange={handleChange}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700" htmlFor="profile-email">Email</label>
                        <input id="profile-email" type="email" name="email" readOnly
                            value={formData.email}
                            onChange={handleChange}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary"
                            required
                        />
                    </div>
                    <Button type="submit" loading={loading}>
                        Update Profile
                    </Button>
                </form>
            </Card>

            <Card className="p-6">
                <h2 className="text-lg font-semibold mb-4">Change Password</h2>
                <form onSubmit={handleChangePassword} className="space-y-4">
                    <div>
                        <label className="block text-sm font-medium text-gray-700" htmlFor="profile-current_password">Current Password</label>
                        <input id="profile-current_password" type="password" name="current_password" autoComplete="current-password"
                            value={formData.current_password}
                            onChange={handleChange}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700" htmlFor="profile-new_password">New Password</label>
                        <input id="profile-new_password" type="password" name="new_password" autoComplete="new-password" placeholder="At least 8 characters" minLength={8}
                            value={formData.new_password}
                            onChange={handleChange}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary"
                            required
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-700" htmlFor="profile-confirm_password">Confirm New Password</label>
                        <input id="profile-confirm_password" type="password" name="confirm_password" autoComplete="new-password"
                            value={formData.confirm_password}
                            onChange={handleChange}
                            className="mt-1 block w-full border border-gray-300 rounded-md shadow-sm py-2 px-3 focus:outline-none focus:ring-primary focus:border-primary"
                            required
                        />
                    </div>
                    <Button type="submit" loading={loading}>
                        Change Password
                    </Button>
                </form>
            </Card>
            <details className="bg-white p-5 rounded">
                <summary className="text-red-600">Delete account</summary>
                <form className="space-y-3" onSubmit={async event=>{
                    event.preventDefault()
                    if(!window.confirm('Permanently delete your account and all tracking history?'))return
                    const password=new FormData(event.currentTarget).get('password')
                    try {await api.delete('/auth/me',{data:{password}});logout(false)}
                    catch {toast.error('Could not delete account. Check your password.')}
                }}>
                    <p>This removes all your businesses, keywords, scans and reports.</p>
                    <input required type="password" name="password" aria-label="Confirm password" autoComplete="current-password" placeholder="Confirm password"/>
                    <button className="text-red-600">Delete permanently</button>
                </form>
            </details>
        </div>
    )
}

export default Profile
