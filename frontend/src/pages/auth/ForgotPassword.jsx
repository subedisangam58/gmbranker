import { useState } from 'react'
import { Link } from 'react-router-dom'
import { api } from '../../services/api'
import Button from '../../components/common/Button'
import { toast } from 'react-toastify'

const ForgotPassword = () => {
    const [email, setEmail] = useState('')
    const [loading, setLoading] = useState(false)
    const [submitted, setSubmitted] = useState(false)

    const handleSubmit = async (e) => {
        e.preventDefault()
        if (!email) {
            toast.warning('Please enter your email address')
            return
        }
        setLoading(true)
        try {
            // This endpoint may not exist yet; adjust to your actual backend
            await api.post('/auth/forgot-password', { email })
            setSubmitted(true)
            toast.success('Password reset link sent to your email')
        } catch (err) {
            toast.error(err.response?.data?.detail || 'Failed to send reset link. Please try again.')
        } finally {
            setLoading(false)
        }
    }

    if (submitted) {
        return (
            <div className="text-center">
                <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Check your inbox</h2>
                <p className="mt-2 text-gray-600 dark:text-gray-400">
                    We've sent a password reset link to <strong>{email}</strong>.
                    Please check your email and follow the instructions.
                </p>
                <Link
                    to="/login"
                    className="mt-4 inline-block text-primary hover:underline"
                >
                    Back to login
                </Link>
            </div>
        )
    }

    return (
        <>
            <h2 className="mt-6 text-center text-3xl font-extrabold text-gray-900 dark:text-white">
                Reset your password
            </h2>
            <p className="mt-2 text-center text-sm text-gray-600 dark:text-gray-400">
                Enter your email address and we'll send you a link to reset your password.
            </p>

            <form className="mt-8 space-y-6" onSubmit={handleSubmit}>
                <div>
                    <input
                        type="email"
                        required
                        className="appearance-none relative block w-full px-3 py-2 border border-gray-300 dark:border-gray-600 placeholder-gray-500 text-gray-900 dark:text-white dark:bg-gray-800 rounded-md focus:outline-none focus:ring-primary focus:border-primary focus:z-10 sm:text-sm"
                        placeholder="Email address"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                </div>

                <div>
                    <Button type="submit" fullWidth loading={loading}>
                        Send Reset Link
                    </Button>
                </div>

                <div className="text-center text-sm">
                    <Link to="/login" className="text-primary hover:underline">
                        Back to login
                    </Link>
                    <span className="text-gray-500 dark:text-gray-400 mx-2">•</span>
                    <Link to="/register" className="text-primary hover:underline">
                        Create new account
                    </Link>
                </div>
            </form>
        </>
    )
}

export default ForgotPassword