import { useEffect, useState } from 'react';
import axiosClient, { getErrorMessage } from '../api/axiosClient';

const RELATIONSHIP_OPTIONS = ['Father', 'Mother', 'Guardian'];

const emptyForm = {
  name: '',
  email: '',
  phone: '',
  relationship: 'Guardian',
  address: '',
  students: [],
};

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function getStudentId(studentRef) {
  if (!studentRef) return '';
  if (typeof studentRef === 'object') return studentRef._id || '';
  return studentRef;
}

function getStudentLabel(studentRef) {
  if (typeof studentRef === 'object' && studentRef !== null) {
    return studentRef.rollNumber
      ? `${studentRef.name} (${studentRef.rollNumber})`
      : studentRef.name || studentRef._id;
  }
  return studentRef;
}

function ParentsPage() {
  const [parents, setParents] = useState([]);
  const [studentList, setStudentList] = useState([]);

  const [formData, setFormData] = useState(emptyForm);
  const [fieldErrors, setFieldErrors] = useState({});
  const [editingId, setEditingId] = useState(null);

  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [deletingId, setDeletingId] = useState(null);

  const [successMessage, setSuccessMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');

  const fetchParents = async () => {
    setLoading(true);
    setErrorMessage('');

    try {
      const response = await axiosClient.get('/parents');
      setParents(Array.isArray(response.data) ? response.data : []);
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      const response = await axiosClient.get('/students');
      setStudentList(Array.isArray(response.data) ? response.data : []);
    } catch {
      setStudentList([]);
    }
  };

  useEffect(() => {
    let ignore = false;

    async function loadInitialData() {
      const [parentRes, studentRes] = await Promise.allSettled([
        axiosClient.get('/parents'),
        axiosClient.get('/students'),
      ]);

      if (ignore) return;

      if (parentRes.status === 'fulfilled') {
        setParents(Array.isArray(parentRes.value.data) ? parentRes.value.data : []);
      } else {
        setErrorMessage(getErrorMessage(parentRes.reason));
      }

      if (studentRes.status === 'fulfilled') {
        setStudentList(Array.isArray(studentRes.value.data) ? studentRes.value.data : []);
      } else {
        setStudentList([]);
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

  const handleStudentToggle = (studentId) => {
    setFormData((prev) => {
      const alreadySelected = prev.students.includes(studentId);
      return {
        ...prev,
        students: alreadySelected
          ? prev.students.filter((id) => id !== studentId)
          : [...prev.students, studentId],
      };
    });
  };

  const validateForm = () => {
    const errors = {};

    if (!formData.name.trim()) {
      errors.name = 'Parent/Guardian name is required.';
    }

    if (!formData.email.trim()) {
      errors.email = 'Email is required.';
    } else if (!emailRegex.test(formData.email.trim())) {
      errors.email = 'Please enter a valid email address.';
    }

    if (!formData.phone.trim()) {
      errors.phone = 'Phone number is required.';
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
      relationship: formData.relationship,
      address: formData.address.trim(),
      students: formData.students,
    };

    setSubmitting(true);

    try {
      if (editingId) {
        const response = await axiosClient.put(`/parents/${editingId}`, payload);
        setParents((prev) =>
          prev.map((parent) => (parent._id === editingId ? response.data : parent))
        );
        setSuccessMessage('Parent updated successfully!');
      } else {
        await axiosClient.post('/parents', payload);
        // Re-fetch so populated students array is displayed properly
        await fetchParents();
        setSuccessMessage('Parent added successfully!');
      }

      resetForm();
    } catch (err) {
      setErrorMessage(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClick = (parent) => {
    setSuccessMessage('');
    setErrorMessage('');
    setFieldErrors({});
    setEditingId(parent._id);
    setFormData({
      name: parent.name || '',
      email: parent.email || '',
      phone: parent.phone || '',
      relationship: parent.relationship || 'Guardian',
      address: parent.address || '',
      students: Array.isArray(parent.students)
        ? parent.students.map(getStudentId).filter(Boolean)
        : [],
    });

    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleDelete = async (parent) => {
    const confirmed = window.confirm(
      `Are you sure you want to delete "${parent.name}"?`
    );
    if (!confirmed) return;

    setSuccessMessage('');
    setErrorMessage('');
    setDeletingId(parent._id);

    try {
      await axiosClient.delete(`/parents/${parent._id}`);
      setParents((prev) => prev.filter((item) => item._id !== parent._id));
      if (editingId === parent._id) {
        resetForm();
      }
      setSuccessMessage('Parent deleted successfully!');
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
          <h1 className="page-title">Parents</h1>
          <p className="page-subtitle">
            Manage parent and guardian records and link them to students.
          </p>
        </div>
        <button
          type="button"
          className="btn btn-secondary"
          onClick={() => {
            fetchParents();
            fetchStudents();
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
              {editingId ? 'Edit Parent / Guardian' : 'Add New Parent / Guardian'}
            </h2>
            <p className="card-subtitle">
              Fields marked with <span className="required">*</span> are required.
            </p>
          </div>
        </div>

        <form className="form-grid" onSubmit={handleSubmit} noValidate>
          <div className="form-group">
            <label htmlFor="parent-name" className="form-label">
              Full Name<span className="required">*</span>
            </label>
            <input
              id="parent-name"
              name="name"
              type="text"
              className="form-input"
              placeholder="e.g., Rajesh Kumar"
              value={formData.name}
              onChange={handleChange}
            />
            {fieldErrors.name && (
              <span className="field-error">{fieldErrors.name}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="parent-email" className="form-label">
              Email<span className="required">*</span>
            </label>
            <input
              id="parent-email"
              name="email"
              type="email"
              className="form-input"
              placeholder="e.g., rajesh@example.com"
              value={formData.email}
              onChange={handleChange}
            />
            {fieldErrors.email && (
              <span className="field-error">{fieldErrors.email}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="parent-phone" className="form-label">
              Phone<span className="required">*</span>
            </label>
            <input
              id="parent-phone"
              name="phone"
              type="tel"
              className="form-input"
              placeholder="e.g., 9876543210"
              value={formData.phone}
              onChange={handleChange}
            />
            {fieldErrors.phone && (
              <span className="field-error">{fieldErrors.phone}</span>
            )}
          </div>

          <div className="form-group">
            <label htmlFor="parent-relationship" className="form-label">
              Relationship
            </label>
            <select
              id="parent-relationship"
              name="relationship"
              className="form-select"
              value={formData.relationship}
              onChange={handleChange}
            >
              {RELATIONSHIP_OPTIONS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div className="form-group form-group-full">
            <label htmlFor="parent-address" className="form-label">
              Address (Optional)
            </label>
            <textarea
              id="parent-address"
              name="address"
              className="form-textarea"
              placeholder="Street, City, State, PIN..."
              value={formData.address}
              onChange={handleChange}
            />
          </div>

          <div className="form-group form-group-full">
            <span className="form-label">Linked Students (Optional)</span>
            {studentList.length === 0 ? (
              <span className="form-hint">
                No students found yet. You can link students here after adding
                them on the Students page.
              </span>
            ) : (
              <div className="checkbox-list">
                {studentList.map((student) => (
                  <label key={student._id} className="checkbox-item">
                    <input
                      type="checkbox"
                      checked={formData.students.includes(student._id)}
                      onChange={() => handleStudentToggle(student._id)}
                    />
                    <span>
                      {student.name} ({student.rollNumber})
                    </span>
                  </label>
                ))}
              </div>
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
                  ? 'Update Parent'
                  : 'Add Parent'}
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
            <h2 className="card-title">Parent List</h2>
            <p className="card-subtitle">
              Total: {parents.length}{' '}
              {parents.length === 1 ? 'record' : 'records'}
            </p>
          </div>
        </div>

        {loading ? (
          <div className="loading-box">
            <div className="spinner" />
            <span>Loading parents...</span>
          </div>
        ) : parents.length === 0 ? (
          <div className="empty-state">
            No parent records found yet. Use the form above to add one.
          </div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Relationship</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Address</th>
                  <th>Students</th>
                  <th>Actions</th>
                </tr>
              </thead>
              <tbody>
                {parents.map((parent) => {
                  const isDeleting = deletingId === parent._id;
                  const linkedStudents = Array.isArray(parent.students)
                    ? parent.students
                    : [];

                  return (
                    <tr key={parent._id}>
                      <td>
                        <strong>{parent.name}</strong>
                      </td>
                      <td>
                        <span className="badge">
                          {parent.relationship || 'Guardian'}
                        </span>
                      </td>
                      <td>{parent.email}</td>
                      <td>{parent.phone}</td>
                      <td>
                        {parent.address ? (
                          parent.address
                        ) : (
                          <span className="muted-text">No address</span>
                        )}
                      </td>
                      <td>
                        {linkedStudents.length > 0 ? (
                          <div className="tag-list">
                            {linkedStudents.map((stu) => (
                              <span key={getStudentId(stu)} className="tag">
                                {getStudentLabel(stu)}
                              </span>
                            ))}
                          </div>
                        ) : (
                          <span className="muted-text">None linked</span>
                        )}
                      </td>
                      <td>
                        <div className="actions-cell">
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            onClick={() => handleEditClick(parent)}
                            disabled={isDeleting}
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => handleDelete(parent)}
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

export default ParentsPage;
