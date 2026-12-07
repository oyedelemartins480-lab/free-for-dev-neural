// Single-file build entry (Vite) — the same app as the Next.js route, bundled into one HTML page.
import { createRoot } from 'react-dom/client';
import NeuralApp from './components/NeuralApp';
import '@fontsource/inter/400.css';
import '@fontsource/inter/500.css';
import '@fontsource/inter/600.css';
import '@fontsource/unbounded/500.css';
import '@fontsource/unbounded/600.css';
import './styles.css';

createRoot(document.getElementById('root')!).render(<NeuralApp />);
