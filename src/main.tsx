// Single-file build entry (Vite) — the same app as the Next.js route, bundled into one HTML page.
import { createRoot } from 'react-dom/client';
import NeuralApp from './components/NeuralApp';
import './styles.css';

createRoot(document.getElementById('root')!).render(<NeuralApp />);
