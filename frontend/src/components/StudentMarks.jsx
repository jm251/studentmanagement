import { useState, useEffect, useCallback } from 'react';
import { getStudent, createMark, updateMark, deleteMark } from '../services/api';
import Swal from 'sweetalert2';

function StudentMarks({ studentId }) {
    const [marks, setMarks] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Add form state
    const [newSubject, setNewSubject] = useState('');
    const [newMarks, setNewMarks] = useState('');
    const [addErrors, setAddErrors] = useState({});

    // Edit state
    const [editingId, setEditingId] = useState(null);
    const [editSubject, setEditSubject] = useState('');
    const [editMarks, setEditMarks] = useState('');
    const [editErrors, setEditErrors] = useState({});

    const fetchMarks = useCallback(async () => {
        try {
            setLoading(true);
            const response = await getStudent(studentId);
            setMarks(response.data.marks || []);
            setError('');
        } catch (err) {
            setError('Failed to load marks.');
        } finally {
            setLoading(false);
        }
    }, [studentId]);

    useEffect(() => {
        if (studentId) {
            fetchMarks();
        }
    }, [studentId, fetchMarks]);

    const validateAddForm = () => {
        const errors = {};
        if (!newSubject.trim()) {
            errors.subject = 'Subject is required';
        } else if (newSubject.trim().length > 100) {
            errors.subject = 'Subject must be 100 characters or less';
        }
        const marksValue = parseInt(newMarks, 10);
        if (newMarks === '') {
            errors.marks = 'Marks is required';
        } else if (isNaN(marksValue) || marksValue < 0 || marksValue > 100) {
            errors.marks = 'Marks must be an integer between 0 and 100';
        }
        setAddErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const validateEditForm = () => {
        const errors = {};
        if (!editSubject.trim()) {
            errors.subject = 'Subject is required';
        } else if (editSubject.trim().length > 100) {
            errors.subject = 'Subject must be 100 characters or less';
        }
        const marksValue = parseInt(editMarks, 10);
        if (editMarks === '') {
            errors.marks = 'Marks is required';
        } else if (isNaN(marksValue) || marksValue < 0 || marksValue > 100) {
            errors.marks = 'Marks must be an integer between 0 and 100';
        }
        setEditErrors(errors);
        return Object.keys(errors).length === 0;
    };

    const handleAdd = async (e) => {
        e.preventDefault();
        if (!validateAddForm()) return;

        try {
            await createMark(studentId, {
                subject: newSubject.trim(),
                marks: parseInt(newMarks, 10),
            });
            await Swal.fire({
                icon: 'success',
                title: 'Success',
                text: 'Mark added successfully',
            });
            setNewSubject('');
            setNewMarks('');
            setAddErrors({});
            await fetchMarks();
        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: err.response?.data?.error || 'Failed to add mark',
            });
        }
    };

    const handleEditClick = (mark) => {
        setEditingId(mark.id);
        setEditSubject(mark.subject);
        setEditMarks(String(mark.marks));
        setEditErrors({});
    };

    const handleEditCancel = () => {
        setEditingId(null);
        setEditSubject('');
        setEditMarks('');
        setEditErrors({});
    };

    const handleEditSave = async (markId) => {
        if (!validateEditForm()) return;

        try {
            await updateMark(markId, {
                subject: editSubject.trim(),
                marks: parseInt(editMarks, 10),
            });
            await Swal.fire({
                icon: 'success',
                title: 'Success',
                text: 'Mark updated successfully',
            });
            setEditingId(null);
            setEditSubject('');
            setEditMarks('');
            setEditErrors({});
            await fetchMarks();
        } catch (err) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: err.response?.data?.error || 'Failed to update mark',
            });
        }
    };

    const handleDelete = async (markId, subject) => {
        const result = await Swal.fire({
            title: 'Delete Mark?',
            text: `Are you sure you want to delete the mark for "${subject}"?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            cancelButtonColor: '#6c757d',
            confirmButtonText: 'Yes, delete it',
        });

        if (result.isConfirmed) {
            try {
                await deleteMark(markId);
                await Swal.fire({
                    icon: 'success',
                    title: 'Deleted',
                    text: 'Mark deleted successfully',
                });
                setMarks((prev) => prev.filter((m) => m.id !== markId));
            } catch (err) {
                Swal.fire({
                    icon: 'error',
                    title: 'Error',
                    text: err.response?.data?.error || 'Failed to delete mark',
                });
            }
        }
    };

    if (loading) {
        return (
            <div className="text-center my-3">
                <div className="spinner-border spinner-border-sm text-primary" role="status">
                    <span className="visually-hidden">Loading marks...</span>
                </div>
            </div>
        );
    }

    if (error) {
        return <div className="alert alert-danger">{error}</div>;
    }

    return (
        <div className="mt-4">
            <h4 className="mb-3">Student Marks</h4>

            {/* Add Mark Form */}
            <form onSubmit={handleAdd} className="row g-2 mb-3 align-items-start">
                <div className="col-md-4">
                    <input
                        type="text"
                        className={`form-control ${addErrors.subject ? 'is-invalid' : ''}`}
                        placeholder="Subject"
                        value={newSubject}
                        onChange={(e) => {
                            setNewSubject(e.target.value);
                            setAddErrors((prev) => ({ ...prev, subject: '' }));
                        }}
                        maxLength={100}
                    />
                    {addErrors.subject && (
                        <div className="invalid-feedback">{addErrors.subject}</div>
                    )}
                </div>
                <div className="col-md-3">
                    <input
                        type="number"
                        className={`form-control ${addErrors.marks ? 'is-invalid' : ''}`}
                        placeholder="Marks (0-100)"
                        value={newMarks}
                        onChange={(e) => {
                            setNewMarks(e.target.value);
                            setAddErrors((prev) => ({ ...prev, marks: '' }));
                        }}
                        min={0}
                        max={100}
                    />
                    {addErrors.marks && (
                        <div className="invalid-feedback">{addErrors.marks}</div>
                    )}
                </div>
                <div className="col-md-2">
                    <button type="submit" className="btn btn-success w-100">
                        Add Mark
                    </button>
                </div>
            </form>

            {/* Marks Table */}
            {marks.length === 0 ? (
                <p className="text-muted">No marks recorded for this student.</p>
            ) : (
                <table className="table table-bordered table-hover">
                    <thead className="table-light">
                        <tr>
                            <th>Subject</th>
                            <th>Marks</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {marks.map((mark) => (
                            <tr key={mark.id}>
                                {editingId === mark.id ? (
                                    <>
                                        <td>
                                            <input
                                                type="text"
                                                className={`form-control form-control-sm ${editErrors.subject ? 'is-invalid' : ''}`}
                                                value={editSubject}
                                                onChange={(e) => {
                                                    setEditSubject(e.target.value);
                                                    setEditErrors((prev) => ({ ...prev, subject: '' }));
                                                }}
                                                maxLength={100}
                                            />
                                            {editErrors.subject && (
                                                <div className="invalid-feedback">{editErrors.subject}</div>
                                            )}
                                        </td>
                                        <td>
                                            <input
                                                type="number"
                                                className={`form-control form-control-sm ${editErrors.marks ? 'is-invalid' : ''}`}
                                                value={editMarks}
                                                onChange={(e) => {
                                                    setEditMarks(e.target.value);
                                                    setEditErrors((prev) => ({ ...prev, marks: '' }));
                                                }}
                                                min={0}
                                                max={100}
                                            />
                                            {editErrors.marks && (
                                                <div className="invalid-feedback">{editErrors.marks}</div>
                                            )}
                                        </td>
                                        <td>
                                            <button
                                                className="btn btn-sm btn-primary me-1"
                                                onClick={() => handleEditSave(mark.id)}
                                            >
                                                Save
                                            </button>
                                            <button
                                                className="btn btn-sm btn-secondary"
                                                onClick={handleEditCancel}
                                            >
                                                Cancel
                                            </button>
                                        </td>
                                    </>
                                ) : (
                                    <>
                                        <td>{mark.subject}</td>
                                        <td>{mark.marks}</td>
                                        <td>
                                            <button
                                                className="btn btn-sm btn-warning me-1"
                                                onClick={() => handleEditClick(mark)}
                                            >
                                                Edit
                                            </button>
                                            <button
                                                className="btn btn-sm btn-danger"
                                                onClick={() => handleDelete(mark.id, mark.subject)}
                                            >
                                                Delete
                                            </button>
                                        </td>
                                    </>
                                )}
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default StudentMarks;
