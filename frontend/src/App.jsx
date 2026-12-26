import { useAuth } from './hooks/useAuth'
function Workspace() {
    const { user } = useAuth()
    return <BusinessProvider key={user?.id || 'guest'}>
        <RankingProvider><AppRoutes /></RankingProvider>
    </BusinessProvider>
}
import { BrowserRouter } from 'react-router-dom'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import AppRoutes from './routes/AppRoutes'
import { AuthProvider } from './context/AuthContext'
import { BusinessProvider } from './context/BusinessContext'
import { RankingProvider } from './context/RankingContext'
import { ThemeProvider } from './context/ThemeContext'

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <AuthProvider>
          <Workspace />
          <ToastContainer position="top-right" autoClose={3000} />
        </AuthProvider>
      </ThemeProvider>
    </BrowserRouter>
  )
}

export default App
