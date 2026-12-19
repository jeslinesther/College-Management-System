import { useEffect, useState } from 'react';
import axiosClient, { getErrorMessage } from '../api/axiosClient';

const emptyForm = {
  name: '',
  code: '',
  description: '',
  headOfDepartment: '',
};

// Helper: safely get the ObjectId string whether a field is populated or not
function getReferenceId(value) {
  if (!value) return '';
  if (typeof value === 'object') return value._id || '';
  return value;
}

// Helper: safely display a populated Staff reference in the table
function getStaffDisplayName(staffRef) {
  if (!staffRef) return null;
  if (typeof staffRef === 'object') {
    return staffRef.name || staffRef._id;
  }
  return staffRef;
}

function DepartmentsPage() {
  const [departments, setDepartments] = useState([]);
  const [staffList, setStaffList] = useState([]);

  const [formData, setFormData] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  // READ: Fetch all departments (and staff options for the HOD dropdown)
  const fetchDepartments = async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await axiosClient.get('/departments');
      setDepartments(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const fetchStaffOptions = async () => {
    try {
      const response = await axiosClient.get('/staff');
      setStaffList(Array.isArray(response.data) ? response.data : []);
    } catch {
      // Keep the page usable even if staff list cannot be loaded yet
      setStaffList([]);
    }
  };

  useEffect(() => {
    let ignore = false;

    async function loadInitialData() {
      const [deptRes, staffRes] = await Promise.allSettled([
        axiosClient.get('/departments'),
        axiosClient.get('/staff'),
      ]);

      if (ignore) return;

      if (deptRes.status === 'fulfilled') {
        setDepartments(Array.isArray(deptRes.value.data) ? deptRes.value.data : []);
      } else {
        setErrorMessage(getErrorMessage(deptRes.reason));
      }

      if (staffRes.status === 'fulfilled') {
        setStaffList(Array.isArray(staffRes.value.data) ? staffRes.value.data : []);
      } else {
        setStaffList([]);
      }

      setLoading(false);
    }

    loadInitialData();

    return () => {
      ignore = true;
    };
  }, []);

  // Update form state whenever a user types or picks from the dropdown
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((prev) => ({
      ...prev,
      [name]: name === 'code' ? value.toUpperCase() : value,
    }));

    // Clear the error for the field being edited
    if (fieldErrors[name]) {
      setFieldErrors((prev) => ({ ...prev, [name]: '' }));
    }
  };

  // Basic client-side form validation matching your Mongoose schema
  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = 'Department name is required.';
    }

    if (!formData.code.trim()) {
      errors.code = 'Department code is required.';
    }

    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  // Reset form back to "Add Department" mode
  const resetForm = () => {
    setFormData(emptyForm);
    setFieldErrors({});
    setEditingId(null);
  };

  // CREATE (POST) or UPDATE (PUT)
  const handleSubmit = async (e) => {
    e.preventDefault();
    setSuccessMessage('');
    setErrorMessage('');

    if (!validateForm()) {
      return;
    }

    // Build payload cleanly (never send "" for an optional MongoDB ObjectId)
    const payload = {
      name: formData.name.trim(),
      code: formData.code.trim().toUpperCase(),
      description: formData.description.trim(),
    };

    if (formData.headOfDepartment) {
      payload.headOfDepartment = formData.headOfDepartment;
    } else if (editingId) {
      // When editing, send null to clear a previously assigned Head of Department
      payload.headOfDepartment = null;
    }

    setSubmitting(true);

    try {
      if (editingId) {
        // UPDATE existing department
        const response = await axiosClient.put(
          `/departments/${editingId}`,
          payload
        );
        setDepartments((prev) =>
          prev.map((dept) => (dept._id === editingId ? response.data : dept))
        );
        setSuccessMessage('Department updated successfully!');
      } else {
        // CREATE new department
        await axiosClient.post('/departments', payload);
        // Re-fetch so any populated headOfDepartment object is displayed properly
        await fetchDepartments();
        setSuccessMessage('Department created successfully!');
      }

      resetForm();
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  // Load selected row into the form for editing
  const handleEditClick = (dept) => {
    setSuccessMessage('');
    setErrorMessage('');
    setFieldErrors({});
    setEditingId(dept._id);
    setFormData({
      name: dept.name || '',
      code: dept.code || '',
      description: dept.description || '',
      headOfDepartment: getReferenceId(dept.headOfDepartment),
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // DELETE a department
  const handleDelete = async (dept) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${dept.name}" (${dept.code})?`
    );
    if (!confirmed) return;

    setSuccessMessage('');
    setErrorMessage('');
    setDeletingId(dept._id);

    try {
      await axiosClient.delete(`/departments/${dept._id}`);
      setDepartments((prev) => prev.filter((item) => item._id !== dept._id));
      if (editingId === dept._id) {
        resetForm();
      }
      setSuccessMessage('Department deleted successfully!');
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
          <h1 className="page-title">Departments</h1>
          <p className="page-subtitle">
            Create, view, edit, and delete college departments.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            fetchDepartments();
            fetchStaffOptions();
          }}
          disabled={loading}
        >
          {loading ? 'Refreshing...' : 'Refresh List'}
        </button>
      </div>

      {/* Success & Error Messages */}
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

      {/* Add / Edit Form Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              {editingId ? 'Edit Department' : 'Add New Department'}
            </h2>
            <p className="card-subtitle">
              Fields marked with <span className="required">*</span> are
              required.
            </p>
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="dept-name" className="form-label">
              Department Name<span className="required">*</span>
            </label>
            <input
              id="dept-name"
              name="name"
              type="text"
              className="form-input"
              placeholder="e.g., Computer Science"
              value={formData.name}
              onChange={handleChange}
            />
            {fieldErrors.name && (
              <span className="field-error">{fieldErrors.name}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="dept-code" className="form-label">
              Department Code<span className="required">*</span>
            </label>
            <input
              id="dept-code"
              name="code"
              type="text"
              className="form-input"
              placeholder="e.g., CSE"
              value={formData.code}
              onChange={handleChange}
            />
            {fieldErrors.code && (
              <span className="field-error">{fieldErrors.code}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="dept-hod" className="form-label">
              Head of Department (Optional)
            </label>
            <select
              id="dept-hod"
              name="headOfDepartment"
              className="form-select"
              value={formData.headOfDepartment}
              onChange={handleChange}
            >
              <option value="">-- None (Optional) --</option>
              {staffList.map((staff) => (
                <option key={staff._id} value={staff._id}>
                  {staff.name || staff._id}
                </option>
              ))}
            </select>
            {staffList.length === 0 && (
              <span className="form-hint">
                No staff records found yet. You can assign a Head of Department
                later.
              </span>
            )}
          </div>

          <div className="form-group form-group-full">
            <label htmlFor="dept-description" className="form-label">
              Description (Optional)
            </label>
            <textarea
              id="dept-description"
              name="description"
              className="form-textarea"
              placeholder="Brief description of the department..."
              value={formData.description}
              onChange={handleChange}
            />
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
                  ? 'Update Department'
                  : 'Add Department'}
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

      {/* Departments Table Card */}
      <div className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">Department List</h2>
            <p className="card-subtitle">
              Total: {departments.length}{' '}
              {departments.length === 1 ? 'department' : 'departments'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="loading-box">
            <div className="spinner" />
            <span>Loading departments...</span>
          </div>
        ) : departments.length === 0 ? (
          <div className="empty-state">
            No departments found yet. Use the form above to add your first
            department.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Code</th>
                  <th>Name</th>
                  <th>Description</th>
                  <th>Head of Department</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {departments.map((dept) => {
                  const hodName = getStaffDisplayName(dept.headOfDepartment);
                  const isDeleting = deletingId === dept._id;

                  return (
                    <tr key={dept._id}>
                      <td>
                        <span className="badge">{dept.code}</span>
                      </td>
                      <td>
                        <strong>{dept.name}</strong>
                      </td>
                      <td>
                        {dept.description ? (
                          dept.description
                        ) : (
                          <span className="muted-text">No description</span>
                        )}
                      </td>
                      <td>
                        {hodName ? (
                          hodName
                        ) : (
                          <span className="muted-text">Not assigned</span>
                        )}
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleEditClick(dept)}
                            disabled={isDeleting}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(dept)}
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

export default DepartmentsPage;