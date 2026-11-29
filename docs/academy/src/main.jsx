import React from 'react';
import { createRoot } from 'react-dom/client';
import Academy from './Academy.jsx';
import {ErrorBoundary} from './ErrorBoundary.jsx';
import {readAppearance,applyAppearance} from './appearance.js';
import './appearance.css';
applyAppearance(readAppearance());
createRoot(document.getElementById('root')).render(<React.StrictMode><ErrorBoundary><Academy /></ErrorBoundary></React.StrictMode>);
