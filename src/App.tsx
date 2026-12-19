import React from 'react';
import { MotionConfig } from 'framer-motion';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { RegisterPage } from './pages/RegisterPage';

/**
 * Standalone entry point mounting ONLY the full-bleed YDS 2027 3D Parliament Registration Page.
 * When integrating into the main YDS portal, place <Route path="/register" element={<RegisterPage />} />
 * outside MainLayout so no site header or footer overlays the chamber.
 */
export const App: React.FC = () => {
  return (
    <MotionConfig reducedMotion="user">
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<RegisterPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </MotionConfig>
  );
};

export default App;
