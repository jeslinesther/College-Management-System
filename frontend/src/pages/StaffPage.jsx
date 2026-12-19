import { useEffect, useState } from 'react';
import axiosClient, { getErrorMessage } from '../api/axiosClient';

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  employeeId: '',
  role: '',
  department: '',
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getReferenceId(value) {
  if (!value) return '';
  if (typeof value === 'object') return value._id || '';
  return value;
}

function getDepartmentLabel(deptRef) {
  if (!deptRef) return null;
  if (typeof deptRef === 'object') {
    return deptRef.code ? `${deptRef.name} (${deptRef.code})` : deptRef.name || deptRef._id;
  }
  return deptRef;
}

function StaffPage() {
  const [staffList, setStaffList] = useState([]);
  const [departments, setDepartments] = useState([]);

  const [formData, setFormData] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const fetchStaff = async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await axiosClient.get('/staff');
      setStaffList(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const fetchDepartments = async () => {
    try {
      const response = await axiosClient.get('/departments');
      setDepartments(Array.isArray(response.data) ? response.data : []);
    } catch {
      setDepartments([]);
    }
  };

  useEffect(() => {
    let ignore = false;

    async function loadInitialData() {
      const [staffRes, deptRes] = await Promise.allSettled([
        axiosClient.get('/staff'),
        axiosClient.get('/departments'),
      ]);

      if (ignore) return;

      if (staffRes.status === 'fulfilled') {
        setStaffList(Array.isArray(staffRes.value.data) ? staffRes.value.data : []);
      } else {
        setErrorMessage(getErrorMessage(staffRes.reason));
      }

      if (deptRes.status === 'fulfilled') {
        setDepartments(Array.isArray(deptRes.value.data) ? deptRes.value.data : []);
      } else {
        setDepartments([]);
      }

      setLoading(false);
    }

    loadInitialData();

    return () => {
      ignore = true;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));

    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = 'Staff name is required.';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!formData.employeeId.trim()) {
      errors.employeeId = 'Employee ID is required.';
    }

    if (!formData.role.trim()) {
      errors.role = 'Role is required.';
    }

    if (!formData.department) {
      errors.department = 'Please select a department.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const resetForm = () => {
    setFormData(emptyForm);
    setFieldErrors({});
    setEditingId(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');

    if (!validateForm()) {
      return;
    }

    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      phone: formData.phone.trim(),
      employeeId: formData.employeeId.trim(),
      role: formData.role.trim(),
      department: formData.department,
    };

    setSubmitting(true);

    try {
      if (editingId) {
        const response = await axiosClient.put(`/staff/${editingId}`, payload);
        setStaffList((prev) =>
          prev.map((member) => (member._id === editingId ? response.data : member))
        );
        setSuccessMessage('Staff member updated successfully!');
      } else {
        await axiosClient.post('/staff', payload);
        // Re-fetch so the populated department object is shown in the table
        await fetchStaff();
        setSuccessMessage('Staff member added successfully!');
      }

      resetForm();
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (member) => {
    setSuccessMessage('');
    setErrorMessage('');
    setFieldErrors({});
    setEditingId(member._id);
    setFormData({
      name: member.name || '',
      email: member.email || '',
      phone: member.phone || '',
      employeeId: member.employeeId || '',
      role: member.role || '',
      department: getReferenceId(member.department),
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (member) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${member.name}" (${member.employeeId})?`
    );
    if (!confirmed) return;

    setSuccessMessage('');
    setErrorMessage('');
    setDeletingId(member._id);

    try {
      await axiosClient.delete(`/staff/${member._id}`);
      setStaffList((prev) => prev.filter((item) => item._id !== member._id));
      if (editingId === member._id) {
        resetForm();
      }
      setSuccessMessage('Staff member deleted successfully!');
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Staff</h1>
          <p className="page-subtitle">
            Manage faculty and staff members linked to college departments.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            fetchStaff();
            fetchDepartments();
          }}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh List'}
        </button>
      </div>

      {successMessage && (
        <div className="alert alert-success" role="status">
          <span>{successMessage}</span>
          <button
            type="button"
            className="alert-close"
            onClick={() => setSuccessMessage('')}
            aria-label="Close success message"
          >
            &times;
          </button>
        </div>
      )}

      {errorMessage && (
        <div className="alert alert-error" role="alert">
          <span>{errorMessage}</span>
          <button
            type="button"
            className="alert-close"
            onClick={() => setErrorMessage('')}
            aria-label="Close error message"
          >
            &times;
          </button>
        </div>
      )}

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              {editingId ? 'Edit Staff Member' : 'Add New Staff Member'}
            </h2>
            <p className="card-subtitle">
              Fields marked with <span className="required">*</span> are required.
            </p>
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="staff-name" className="form-label">
              Full Name<span className="required">*</span>
            </label>
            <input
              id="staff-name"
              name="name"
              type="text"
              className="form-input"
              placeholder="e.g., Dr. Priya Sharma"
              value={formData.name}
              onChange={handleChange}
            />
            {fieldErrors.name && (
              <span className="field-error">{fieldErrors.name}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="staff-employeeId" className="form-label">
              Employee ID<span className="required">*</span>
            </label>
            <input
              id="staff-employeeId"
              name="employeeId"
              type="text"
              className="form-input"
              placeholder="e.g., EMP001"
              value={formData.employeeId}
              onChange={handleChange}
            />
            {fieldErrors.employeeId && (
              <span className="field-error">{fieldErrors.employeeId}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="staff-email" className="form-label">
              Email<span className="required">*</span>
            </label>
            <input
              id="staff-email"
              name="email"
              type="email"
              className="form-input"
              placeholder="e.g., priya@college.edu"
              value={formData.email}
              onChange={handleChange}
            />
            {fieldErrors.email && (
              <span className="field-error">{fieldErrors.email}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="staff-phone" className="form-label">
              Phone (Optional)
            </label>
            <input
              id="staff-phone"
              name="phone"
              type="tel"
              className="form-input"
              placeholder="e.g., 9876543210"
              value={formData.phone}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="staff-role" className="form-label">
              Role<span className="required">*</span>
            </label>
            <input
              id="staff-role"
              name="role"
              type="text"
              className="form-input"
              placeholder="e.g., Professor, Lecturer, HOD"
              value={formData.role}
              onChange={handleChange}
            />
            {fieldErrors.role && (
              <span className="field-error">{fieldErrors.role}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="staff-department" className="form-label">
              Department<span className="required">*</span>
            </label>
            <select
              id="staff-department"
              name="department"
              className="form-select"
              value={formData.department}
              onChange={handleChange}
            >
              <option value="">-- Select Department --</option>
              {departments.map((dept) => (
                <option key={dept._id} value={dept._id}>
                  {dept.name} ({dept.code})
                </option>
              ))}
            </select>
            {fieldErrors.department && (
              <span className="field-error">{fieldErrors.department}</span>
            )}
            {departments.length === 0 && (
              <span className="form-hint">
                Please create a department first before adding staff.
              </span>
            )}
          </div>

          <div className="form-actions">
            <button
              type="submit"
              className="btn btn-primary"
              disabled={submitting}
            >
              {submitting
                ? editingId
                  ? 'Updating...'
                  : 'Saving...'
                : editingId
                  ? 'Update Staff'
                  : 'Add Staff'}
            </button>

            {editingId && (
              <button
                type="button"
                className="btn btn-secondary"
                onClick={resetForm}
                disabled={submitting}
              >
                Cancel Edit
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Staff List</h2>
            <p className="card-subtitle">
              Total: {staffList.length}{' '}
              {staffList.length === 1 ? 'member' : 'members'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="loading-box">
            <div className="spinner" />
            <span>Loading staff members...</span>
          </div>
        ) : staffList.length === 0 ? (
          <div className="empty-state">
            No staff records found yet. Use the form above to add a staff member.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Employee ID</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Role</th>
                  <th>Department</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {staffList.map((member) => {
                  const deptLabel = getDepartmentLabel(member.department);
                  const isDeleting = deletingId === member._id;

                  return (
                    <tr key={member._id}>
                      <td>
                        <span className="badge">{member.employeeId}</span>
                      </td>
                      <td>
                        <strong>{member.name}</strong>
                      </td>
                      <td>{member.email}</td>
                      <td>
                        {member.phone ? (
                          member.phone
                        ) : (
                          <span className="muted-text">N/A</span>
                        )}
                      </td>
                      <td>{member.role}</td>
                      <td>
                        {deptLabel ? (
                          deptLabel
                        ) : (
                          <span className="muted-text">Not assigned</span>
                        )}
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleEditClick(member)}
                            disabled={isDeleting}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(member)}
                            disabled={isDeleting}
                          >
                            {isDeleting ? 'Deleting...' : 'Delete'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

export default StaffPage;
