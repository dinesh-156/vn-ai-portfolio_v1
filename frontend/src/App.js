import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import Layout from '@/components/Layout';
import Dashboard from '@/pages/Dashboard';
import UploadPage from '@/pages/UploadPage';
import PoemDetail from '@/pages/PoemDetail';
import Library from '@/pages/Library';
import CostInsights from '@/pages/CostInsights';
import Settings from '@/pages/Settings';

export default function App() {
    return (
        <BrowserRouter>
            <Routes>
                <Route element={<Layout />}>
                    <Route path="/" element={<Dashboard />} />
                    <Route path="/upload" element={<UploadPage />} />
                    <Route path="/library" element={<Library />} />
                    <Route path="/poems/:id" element={<PoemDetail />} />
                    <Route path="/cost" element={<CostInsights />} />
                    <Route path="/settings" element={<Settings />} />
                    <Route path="*" element={<Navigate to="/" />} />
                </Route>
            </Routes>
            <Toaster richColors position="bottom-right" />
        </BrowserRouter>
    );
}
