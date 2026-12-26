export const Card = ({ children, className = '', ...props }) => {
    return (
        <div {...props} className={`bg-white dark:bg-gray-800 shadow rounded-lg ${className}`}>
            {children}
        </div>
    )
}
