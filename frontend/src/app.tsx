import { Navigate, Route, Routes } from 'react-router';
import { AuthProvider, RequireAuth } from './core/auth.tsx';
import { LoginPage } from './features/auth/login-page.tsx';
import { MeetingDetailPage } from './features/meetings/meeting-detail-page.tsx';
import { MeetingsPage } from './features/meetings/meetings-page.tsx';
import { NewMeetingPage } from './features/meetings/new-meeting-page.tsx';
import { ProposalsPage } from './features/proposals/proposals-page.tsx';
import { TasksPage } from './features/tasks/tasks-page.tsx';
import { AppLayout } from './shared/app-layout.tsx';

export function App() {
  return (
    <AuthProvider>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route element={<RequireAuth />}>
          <Route element={<AppLayout />}>
            <Route index element={<Navigate to="/meetings" replace />} />
            <Route path="/meetings" element={<MeetingsPage />} />
            <Route path="/meetings/new" element={<NewMeetingPage />} />
            <Route path="/meetings/:meetingId" element={<MeetingDetailPage />} />
            <Route path="/tasks" element={<TasksPage />} />
            <Route path="/proposals" element={<ProposalsPage />} />
            <Route path="*" element={<Navigate to="/meetings" replace />} />
          </Route>
        </Route>
      </Routes>
    </AuthProvider>
  );
}
