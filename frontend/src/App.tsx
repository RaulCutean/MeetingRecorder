import { NavLink, Route, Routes } from 'react-router';

function Placeholder({ title }: { title: string }) {
  return <h1>{title}</h1>;
}

export default function App() {
  return (
    <>
      <nav className="nav">
        <strong>Meeting Recorder</strong>
        <NavLink to="/meetings">Meetings</NavLink>
        <NavLink to="/tasks">Tasks</NavLink>
        <NavLink to="/proposals">Proposals</NavLink>
      </nav>
      <main className="main">
        <Routes>
          <Route path="/" element={<Placeholder title="Meeting Recorder" />} />
          <Route path="/meetings" element={<Placeholder title="Meetings" />} />
          <Route path="/tasks" element={<Placeholder title="Tasks" />} />
          <Route path="/proposals" element={<Placeholder title="Proposals" />} />
        </Routes>
      </main>
    </>
  );
}
