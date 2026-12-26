const Button = ({ children, type = 'button', fullWidth = false, loading = false, disabled = false, onClick, className = '' }) => {
    return (
        <button
            type={type}
            onClick={onClick}
            disabled={loading || disabled}
            className={`${fullWidth ? 'w-full' : ''} flex justify-center py-2 px-4 border border-transparent rounded-md shadow-sm text-sm font-medium focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary disabled:opacity-50 ${className}`}
        >
            {loading ? 'Loading...' : children}
        </button>
    )
}

export default Button
