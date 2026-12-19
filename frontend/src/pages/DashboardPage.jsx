import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import axiosClient, { getErrorMessage } from '../api/axiosClient';

const initialCounts = {
  departments: 0,
  students: 0,
  staff: 0,
  parents: 0,
};

function DashboardPage() {
  const [counts, setCounts] = useState(initialCounts);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardCounts = async () => {
    setLoading(true);
    setError('');

    try {
      const [deptRes, studentRes, staffRes, parentRes] = await Promise.all([
        axiosClient.get('/departments'),
        axiosClient.get('/students'),
        axiosClient.get('/staff'),
        axiosClient.get('/parents'),
      ]);

      setCounts({
        departments: Array.isArray(deptRes.data) ? deptRes.data.length : 0,
        students: Array.isArray(studentRes.data) ? studentRes.data.length : 0,
        staff: Array.isArray(staffRes.data) ? staffRes.data.length : 0,
        parents: Array.isArray(parentRes.data) ? parentRes.data.length : 0,
      });
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let ignore = false;

    async function loadInitialCounts() {
      try {
        const [deptRes, studentRes, staffRes, parentRes] = await Promise.all([
          axiosClient.get('/departments'),
          axiosClient.get('/students'),
          axiosClient.get('/staff'),
          axiosClient.get('/parents'),
        ]);

        if (!ignore) {
          setCounts({
            departments: Array.isArray(deptRes.data) ? deptRes.data.length : 0,
            students: Array.isArray(studentRes.data) ? studentRes.data.length : 0,
            staff: Array.isArray(staffRes.data) ? staffRes.data.length : 0,
            parents: Array.isArray(parentRes.data) ? parentRes.data.length : 0,
          });
        }
      } catch (err) {
        if (!ignore) {
          setError(getErrorMessage(err));
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    }

    loadInitialCounts();

    return () => {
      ignore = true;
    };
  }, []);

  const cards = [
    { label: 'Departments', value: counts.departments, to: '/departments' },
    { label: 'Students', value: counts.students, to: '/students' },
    { label: 'Staff', value: counts.staff, to: '/staff' },
    { label: 'Parents', value: counts.parents, to: '/parents' },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Dashboard</h1>
          <p className="page-subtitle">
            Overview of records stored in your MongoDB database.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={fetchDashboardCounts}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh Counts'}
        </button>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          <span>{error}</span>
          <button
            type="button"
            className="alert-close"
            onClick={() => setError('')}
            aria-label="Close error message"
          >
            &times;
          </button>
        </div>
      )}

      {loading ? (
        <div className="card">
          <div className="loading-box">
            <div className="spinner" />
            <span>Loading live counts from backend...</span>
          </div>
        </div>
      ) : (
        <div className="stats-grid">
          {cards.map((card) => (
            <Link key={card.label} to={card.to} className="stat-card">
              <span className="stat-label">{card.label}</span>
              <span className="stat-value">{card.value}</span>
              <span className="stat-hint">Manage {card.label} &rarr;</span>
            </Link>
          ))}
        </div>
      )}

      <div className="card">
        <h2 className="card-title">Getting Started</h2>
        <p className="card-subtitle" style={{ marginTop: '8px' }}>
          If you see counts (even 0) with no error banner above, your React
          frontend, Axios client, Vite proxy, Express backend, and MongoDB
          connection are all talking to each other correctly.
        </p>
      </div>
    </div>
  );
}

export default DashboardPage;