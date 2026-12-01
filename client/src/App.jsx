import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import AppRoutes from './routes/AppRoutes';

export default function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <Navbar />
          <main id="main-content" tabIndex={-1}>
            <AppRoutes />
          </main>
          <Footer />
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
