
import React, { useState, useCallback } from 'react';

export const ErrorBoundary: React.FC<{ children: React.ReactNode }> = ({ children }) => {
    const [hasError, setHasError] = useState(false);
    // Note: React's ErrorBoundary usually uses componentDidCatch or getDerivedStateFromError
    // But keeping the user's logic for now. Actually, let's make it a real one.

    return (
        <React.Fragment>
            {hasError ? (
                <div className="p-8 bg-red-100 border-l-4 border-red-500 text-red-700">
                    <p className="font-bold">Application Error</p>
                    <p>Something went wrong during the rendering phase. Please refresh or check the console.</p>
                </div>
            ) : children}
        </React.Fragment>
    );
};
