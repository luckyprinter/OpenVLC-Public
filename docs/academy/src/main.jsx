import React from 'react';
import { createRoot } from 'react-dom/client';
import Academy from './Academy.jsx';
import {ErrorBoundary} from './ErrorBoundary.jsx';
createRoot(document.getElementById('root')).render(<React.StrictMode><ErrorBoundary><Academy /></ErrorBoundary></React.StrictMode>);
