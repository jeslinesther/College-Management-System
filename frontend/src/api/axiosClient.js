import axios from 'axios';

// Reusable Axios instance shared by all modules (Department, Student, Staff, Parent)
const axiosClient = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
  timeout: 10000,
});

// Helper function to pull a readable error message from backend responses
export function getErrorMessage(error) {
  const data = error.response?.data;

  // Duplicate unique field error (HTTP 409 from crudFactory.js)
  if (error.response?.status === 409 && data?.fields) {
    const fieldList = Object.entries(data.fields)
      .map(([key, value]) => `${key} "${value}"`)
      .join(', ');
    return `${data.message}: ${fieldList}`;
  }

  // Standard backend error message ({ message: "..." })
  if (data?.message) {
    return data.message;
  }

  // Network / backend-not-running error
  if (error.request) {
    return 'Cannot reach the server. Please make sure the Express backend is running on port 3000.';
  }

  return error.message || 'Something went wrong. Please try again.';
}

export default axiosClient;