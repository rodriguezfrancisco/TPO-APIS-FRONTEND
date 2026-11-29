import { createRoot } from 'react-dom/client';
import { BrowserRouter } from 'react-router-dom';
import App from './App.jsx';
import './index.css';
import { Provider } from 'react-redux';
import {store} from "./components/Redux/store.js"
import ProtectionScreen from './components/ProtectionScreen';
import { installRateLimitGuard } from './components/RateLimitGuard';

// Intercepta las respuestas 429 del backend antes de que arranque la app
installRateLimitGuard();

createRoot(document.getElementById('root')).render(
  
  <Provider store={store}>
    <BrowserRouter>
      <ProtectionScreen>
        <App />
      </ProtectionScreen>
    </BrowserRouter>
  </Provider>
  
);
