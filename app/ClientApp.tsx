'use client';
import dynamic from 'next/dynamic';

// WebGL + window APIs: render on the client only
const NeuralApp = dynamic(() => import('../src/components/NeuralApp'), { ssr: false });
export default function ClientApp() { return <NeuralApp />; }
