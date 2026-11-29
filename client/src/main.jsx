import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { iniciarEfectos } from './efectos.js';
import './styles.css';
import './estilos-diseno.css';
import './acceso.css';
import './inicio-holo.css';

iniciarEfectos();
createRoot(document.getElementById('root')).render(<App />);
