import { useEffect, useState } from 'react';
import axiosClient, { getErrorMessage } from '../api/axiosClient';

const emptyForm = {
  name: '',
  email: '',
  rollNumber: '',
  phone: '',
  dateOfBirth: '',
  department: '',
  parent: '',
  mentor: '',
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

function getNameLabel(ref) {
  if (!ref) return null;
  if (typeof ref === 'object') {
    return ref.name || ref._id;
  }
  return ref;
}

// Convert ISO date string from MongoDB into YYYY-MM-DD for <input type="date" />
function toDateInputValue(dateValue) {
  if (!dateValue) return '';
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return '';
  return date.toISOString().split('T')[0];
}

function formatDisplayDate(dateValue) {
  if (!dateValue) return null;
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

function StudentsPage() {
  const [students, setStudents] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [parents, setParents] = useState([]);
  const [staffList, setStaffList] = useState([]);

  const [formData, setFormData] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const fetchStudents = async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await axiosClient.get('/students');
      setStudents(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const fetchRelatedOptions = async () => {
    const [deptRes, parentRes, staffRes] = await Promise.allSettled([
      axiosClient.get('/departments'),
      axiosClient.get('/parents'),
      axiosClient.get('/staff'),
    ]);

    setDepartments(
      deptRes.status === 'fulfilled' && Array.isArray(deptRes.value.data)
        ? deptRes.value.data
        : []
    );
    setParents(
      parentRes.status === 'fulfilled' && Array.isArray(parentRes.value.data)
        ? parentRes.value.data
        : []
    );
    setStaffList(
      staffRes.status === 'fulfilled' && Array.isArray(staffRes.value.data)
        ? staffRes.value.data
        : []
    );
  };

  useEffect(() => {
    let ignore = false;

    async function loadInitialData() {
      const [studentRes, deptRes, parentRes, staffRes] = await Promise.allSettled([
        axiosClient.get('/students'),
        axiosClient.get('/departments'),
        axiosClient.get('/parents'),
        axiosClient.get('/staff'),
      ]);

      if (ignore) return;

      if (studentRes.status === 'fulfilled') {
        setStudents(Array.isArray(studentRes.value.data) ? studentRes.value.data : []);
      } else {
        setErrorMessage(getErrorMessage(studentRes.reason));
      }

      setDepartments(
        deptRes.status === 'fulfilled' && Array.isArray(deptRes.value.data)
          ? deptRes.value.data
          : []
      );
      setParents(
        parentRes.status === 'fulfilled' && Array.isArray(parentRes.value.data)
          ? parentRes.value.data
          : []
      );
      setStaffList(
        staffRes.status === 'fulfilled' && Array.isArray(staffRes.value.data)
          ? staffRes.value.data
          : []
      );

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
      errors.name = 'Student name is required.';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!formData.rollNumber.trim()) {
      errors.rollNumber = 'Roll number is required.';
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

    // Build payload cleanly (never send "" for optional ObjectIds or Date)
    const payload = {
      name: formData.name.trim(),
      email: formData.email.trim().toLowerCase(),
      rollNumber: formData.rollNumber.trim(),
      phone: formData.phone.trim(),
      department: formData.department,
    };

    if (formData.dateOfBirth) {
      payload.dateOfBirth = formData.dateOfBirth;
    } else if (editingId) {
      payload.dateOfBirth = null;
    }

    if (formData.parent) {
      payload.parent = formData.parent;
    } else if (editingId) {
      payload.parent = null;
    }

    if (formData.mentor) {
      payload.mentor = formData.mentor;
    } else if (editingId) {
      payload.mentor = null;
    }

    setSubmitting(true);

    try {
      if (editingId) {
        const response = await axiosClient.put(`/students/${editingId}`, payload);
        setStudents((prev) =>
          prev.map((student) => (student._id === editingId ? response.data : student))
        );
        setSuccessMessage('Student updated successfully!');
      } else {
        await axiosClient.post('/students', payload);
        // Re-fetch so department, parent, and mentor are returned populated
        await fetchStudents();
        setSuccessMessage('Student added successfully!');
      }

      resetForm();
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (student) => {
    setSuccessMessage('');
    setErrorMessage('');
    setFieldErrors({});
    setEditingId(student._id);
    setFormData({
      name: student.name || '',
      email: student.email || '',
      rollNumber: student.rollNumber || '',
      phone: student.phone || '',
      dateOfBirth: toDateInputValue(student.dateOfBirth),
      department: getReferenceId(student.department),
      parent: getReferenceId(student.parent),
      mentor: getReferenceId(student.mentor),
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (student) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${student.name}" (${student.rollNumber})?`
    );
    if (!confirmed) return;

    setSuccessMessage('');
    setErrorMessage('');
    setDeletingId(student._id);

    try {
      await axiosClient.delete(`/students/${student._id}`);
      setStudents((prev) => prev.filter((item) => item._id !== student._id));
      if (editingId === student._id) {
        resetForm();
      }
      setSuccessMessage('Student deleted successfully!');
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
          <h1 className="page-title">Students</h1>
          <p className="page-subtitle">
            Manage students and their department, parent, and mentor links.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            fetchStudents();
            fetchRelatedOptions();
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
              {editingId ? 'Edit Student' : 'Add New Student'}
            </h2>
            <p className="card-subtitle">
              Fields marked with <span className="required">*</span> are required.
            </p>
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="student-name" className="form-label">
              Full Name<span className="required">*</span>
            </label>
            <input
              id="student-name"
              name="name"
              type="text"
              className="form-input"
              placeholder="e.g., Arjun Mehta"
              value={formData.name}
              onChange={handleChange}
            />
            {fieldErrors.name && (
              <span className="field-error">{fieldErrors.name}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="student-rollNumber" className="form-label">
              Roll Number<span className="required">*</span>
            </label>
            <input
              id="student-rollNumber"
              name="rollNumber"
              type="text"
              className="form-input"
              placeholder="e.g., CSE2026001"
              value={formData.rollNumber}
              onChange={handleChange}
            />
            {fieldErrors.rollNumber && (
              <span className="field-error">{fieldErrors.rollNumber}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="student-email" className="form-label">
              Email<span className="required">*</span>
            </label>
            <input
              id="student-email"
              name="email"
              type="email"
              className="form-input"
              placeholder="e.g., arjun@college.edu"
              value={formData.email}
              onChange={handleChange}
            />
            {fieldErrors.email && (
              <span className="field-error">{fieldErrors.email}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="student-phone" className="form-label">
              Phone (Optional)
            </label>
            <input
              id="student-phone"
              name="phone"
              type="tel"
              className="form-input"
              placeholder="e.g., 9876543210"
              value={formData.phone}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="student-dob" className="form-label">
              Date of Birth (Optional)
            </label>
            <input
              id="student-dob"
              name="dateOfBirth"
              type="date"
              className="form-input"
              value={formData.dateOfBirth}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label htmlFor="student-department" className="form-label">
              Department<span className="required">*</span>
            </label>
            <select
              id="student-department"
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
                Please create a department first before adding students.
              </span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="student-parent" className="form-label">
              Parent / Guardian (Optional)
            </label>
            <select
              id="student-parent"
              name="parent"
              className="form-select"
              value={formData.parent}
              onChange={handleChange}
            >
              <option value="">-- None (Optional) --</option>
              {parents.map((parent) => (
                <option key={parent._id} value={parent._id}>
                  {parent.name} ({parent.relationship || 'Guardian'})
                </option>
              ))}
            </select>
          </div>

          <div className="form-group">
            <label htmlFor="student-mentor" className="form-label">
              Mentor / Staff (Optional)
            </label>
            <select
              id="student-mentor"
              name="mentor"
              className="form-select"
              value={formData.mentor}
              onChange={handleChange}
            >
              <option value="">-- None (Optional) --</option>
              {staffList.map((staff) => (
                <option key={staff._id} value={staff._id}>
                  {staff.name} ({staff.employeeId})
                </option>
              ))}
            </select>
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
                  ? 'Update Student'
                  : 'Add Student'}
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
            <h2 className="card-title">Student List</h2>
            <p className="card-subtitle">
              Total: {students.length}{' '}
              {students.length === 1 ? 'student' : 'students'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="loading-box">
            <div className="spinner" />
            <span>Loading students...</span>
          </div>
        ) : students.length === 0 ? (
          <div className="empty-state">
            No students found yet. Use the form above to add your first student.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Roll No.</th>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>DOB</th>
                  <th>Department</th>
                  <th>Parent</th>
                  <th>Mentor</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {students.map((student) => {
                  const deptLabel = getDepartmentLabel(student.department);
                  const parentLabel = getNameLabel(student.parent);
                  const mentorLabel = getNameLabel(student.mentor);
                  const dobLabel = formatDisplayDate(student.dateOfBirth);
                  const isDeleting = deletingId === student._id;

                  return (
                    <tr key={student._id}>
                      <td>
                        <span className="badge">{student.rollNumber}</span>
                      </td>
                      <td>
                        <strong>{student.name}</strong>
                      </td>
                      <td>{student.email}</td>
                      <td>
                        {student.phone ? (
                          student.phone
                        ) : (
                          <span className="muted-text">N/A</span>
                        )}
                      </td>
                      <td>
                        {dobLabel ? (
                          dobLabel
                        ) : (
                          <span className="muted-text">N/A</span>
                        )}
                      </td>
                      <td>
                        {deptLabel ? (
                          deptLabel
                        ) : (
                          <span className="muted-text">Not assigned</span>
                        )}
                      </td>
                      <td>
                        {parentLabel ? (
                          parentLabel
                        ) : (
                          <span className="muted-text">Not assigned</span>
                        )}
                      </td>
                      <td>
                        {mentorLabel ? (
                          mentorLabel
                        ) : (
                          <span className="muted-text">Not assigned</span>
                        )}
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleEditClick(student)}
                            disabled={isDeleting}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(student)}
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

export default StudentsPage;
