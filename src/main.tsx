import { createRoot } from 'react-dom/client';
import { App } from './ui/App';
import './styles.css';
import { installSound } from './audio/sound';
installSound();
createRoot(document.getElementById('root')!).render(<App />);
