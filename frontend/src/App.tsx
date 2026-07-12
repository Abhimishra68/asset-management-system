import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { DashboardShell } from './components/layout/DashboardShell';
import { DashboardOverview } from './pages/DashboardOverview';
import { OrgSetup } from './pages/org/OrgSetup';
import { Login } from './pages/auth/Login';
import { Signup } from './pages/auth/Signup';
import { ProtectedRoute } from './components/guards/ProtectedRoute';
import { Role } from '@assetflow/shared';

import { AssetDirectory } from './pages/assets/AssetDirectory';
import { AssetRegister } from './pages/assets/AssetRegister';
import { AssetDetail } from './pages/assets/AssetDetail';
import { Bookings } from './pages/bookings/Bookings';
import { Maintenance } from './pages/maintenance/Maintenance';
import { Audits } from './pages/audits/Audits';
import { Analytics } from './pages/analytics/Analytics';

import { ActivityLogs } from './pages/activity-logs/ActivityLogs';
import { TransferRequests } from './pages/transfers/TransferRequests';

// Stub components for remaining routing endpoints
const StubPage = ({ title }: { title: string }) => (
  <div className="p-6 border border-slate-850 bg-slate-900/20 rounded-2xl">
    <h2 className="text-xl font-bold mb-2">{title}</h2>
    <p className="text-slate-405 font-medium">This module is scheduled for implementation in a later phase.</p>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/signup" element={<Signup />} />
        
        {/* Main Dashboard Pages */}
        <Route 
          path="/" 
          element={
            <ProtectedRoute>
              <DashboardShell />
            </ProtectedRoute>
          }
        >
          <Route index element={<DashboardOverview />} />
          <Route 
            path="org" 
            element={
              <ProtectedRoute allowedRoles={[Role.Admin]}>
                <OrgSetup />
              </ProtectedRoute>
            } 
          />
          <Route path="assets" element={<AssetDirectory />} />
          <Route 
            path="assets/new" 
            element={
              <ProtectedRoute allowedRoles={[Role.Admin, Role.AssetManager]}>
                <AssetRegister />
              </ProtectedRoute>
            } 
          />
          <Route path="assets/:id" element={<AssetDetail />} />
          <Route 
            path="transfers" 
            element={
              <ProtectedRoute allowedRoles={[Role.Admin, Role.AssetManager, Role.DepartmentHead]}>
                <TransferRequests />
              </ProtectedRoute>
            } 
          />
          <Route path="bookings" element={<Bookings />} />
          <Route path="maintenance" element={<Maintenance />} />
          <Route path="audits" element={<Audits />} />
          <Route path="analytics" element={<Analytics />} />
          <Route path="activity-logs" element={<ActivityLogs />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
