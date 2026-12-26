const Loader = ({ size = 'md', fullScreen = false }) => {
    const sizes = {
        sm: 'h-6 w-6 border-2',
        md: 'h-10 w-10 border-4',
        lg: 'h-16 w-16 border-4',
    }

    const spinner = (
        <div
            className={`${sizes[size]} animate-spin rounded-full border-primary border-t-transparent`}
            role="status"
            aria-label="Loading"
        />
    )

    if (fullScreen) {
        return (
            <div className="fixed inset-0 bg-white bg-opacity-75 flex items-center justify-center z-50">
                {spinner}
            </div>
        )
    }

    return <div className="flex justify-center p-4">{spinner}</div>
}

export default Loader