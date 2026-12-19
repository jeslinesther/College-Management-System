import { BrowserRouter, Route, Routes } from 'react-router-dom';
import Layout from './components/Layout';
import DashboardPage from './pages/DashboardPage';
import DepartmentsPage from './pages/DepartmentsPage';
import ParentsPage from './pages/ParentsPage';
import StaffPage from './pages/StaffPage';
import StudentsPage from './pages/StudentsPage';
import './App.css';

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="departments" element={<DepartmentsPage />} />
          <Route path="students" element={<StudentsPage />} />
          <Route path="staff" element={<StaffPage />} />
          <Route path="parents" element={<ParentsPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;