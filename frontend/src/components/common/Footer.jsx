const Footer = () => {
    return (
        <footer className="bg-white dark:bg-gray-800 border-t border-gray-200 dark:border-gray-700 py-4 px-6">
            <div className="flex justify-between items-center text-sm text-gray-600 dark:text-gray-400">
                <span>© {new Date().getFullYear()} GBR Tracker. All rights reserved.</span>
                <span>Built with ❤️ for local SEO</span>
            </div>
        </footer>
    )
}

export default Footer