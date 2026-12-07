import { MotionConfig } from 'motion/react';
import { AdminPortal } from './components/AdminPortal';
import { AuthView } from './components/AuthView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { NotificationCenter } from './components/NotificationCenter';
import { StudentPortal } from './components/StudentPortal';
import { LabProvider, useLab } from './context/LabContext';

function LabRouter() {
  const { authReady, currentStudent, currentAdmin, portalMode } = useLab();

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F4F7F2] flex items-center justify-center p-6">
        <div className="text-center space-y-2">
          <div className="w-8 h-8 border-2 border-[#315C43] border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-medium text-[#193B2A]">Connecting to LabVault...</p>
        </div>
      </div>
    );
  }

  if (portalMode === 'admin' && currentAdmin) {
    return <AdminPortal />;
  }
  if (portalMode === 'student' && currentStudent) {
    return <StudentPortal />;
  }
  return <AuthView />;
}

export default function App() {
  return (
    <ErrorBoundary>
      <MotionConfig reducedMotion="user">
        <LabProvider>
          <LabRouter />
          <NotificationCenter />
        </LabProvider>
      </MotionConfig>
    </ErrorBoundary>
  );
}
