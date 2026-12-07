// Single-file build entry (Vite) — the same app as the Next.js route, bundled into one HTML page.
import { createRoot } from 'react-dom/client';
import NeuralApp from './components/NeuralApp';
import '@fontsource/inter/latin-400.css';
import '@fontsource/inter/latin-500.css';
import '@fontsource/inter/latin-600.css';
import '@fontsource/unbounded/latin-500.css';
import '@fontsource/unbounded/latin-600.css';
import './styles.css';

createRoot(document.getElementById('root')!).render(<NeuralApp />);
