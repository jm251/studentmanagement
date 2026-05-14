import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import { getStudents, deleteStudent } from '../services/api';

function StudentList() {
    const navigate = useNavigate();
    const [students, setStudents] = useState([]);
    const [pagination, setPagination] = useState({
        total: 0,
        page: 1,
        totalPages: 1,
        limit: 10,
    });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    const fetchStudents = async (page = 1) => {
        setLoading(true);
        setError('');
        try {
            const response = await getStudents(page, pagination.limit);
            setStudents(response.data.data);
            setPagination(response.data.pagination);
        } catch (err) {
            setError('Failed to load student data. Please try again later.');
            setStudents([]);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        fetchStudents(pagination.page);
    }, []);

    const handlePreviousPage = () => {
        if (pagination.page > 1) {
            fetchStudents(pagination.page - 1);
        }
    };

    const handleNextPage = () => {
        if (pagination.page < pagination.totalPages) {
            fetchStudents(pagination.page + 1);
        }
    };

    const handlePageClick = (page) => {
        if (page !== pagination.page) {
            fetchStudents(page);
        }
    };

    const getPageNumbers = () => {
        const { page, totalPages } = pagination;
        const pages = [];
        const maxVisible = 5;

        if (totalPages <= maxVisible) {
            for (let i = 1; i <= totalPages; i++) {
                pages.push(i);
            }
        } else {
            let start = Math.max(1, page - 2);
            let end = Math.min(totalPages, start + maxVisible - 1);

            if (end - start < maxVisible - 1) {
                start = Math.max(1, end - maxVisible + 1);
            }

            for (let i = start; i <= end; i++) {
                pages.push(i);
            }
        }

        return pages;
    };

    const getRecordRange = () => {
        const { page, limit, total } = pagination;
        if (total === 0) return 'No records';
        const start = (page - 1) * limit + 1;
        const end = Math.min(page * limit, total);
        return `Showing ${start}-${end} of ${total} records`;
    };

    const handleDelete = (student) => {
        Swal.fire({
            title: 'Are you sure?',
            text: `Delete student ${student.first_name} ${student.last_name}?`,
            icon: 'warning',
            showCancelButton: true,
            confirmButtonColor: '#d33',
            confirmButtonText: 'Yes, delete',
            showLoaderOnConfirm: true,
            preConfirm: async () => {
                try {
                    await deleteStudent(student.id);
                } catch (error) {
                    Swal.showValidationMessage(
                        error.response?.data?.error || 'Failed to delete student'
                    );
                }
            },
            allowOutsideClick: () => !Swal.isLoading(),
        }).then((result) => {
            if (result.isConfirmed) {
                Swal.fire({
                    title: 'Deleted!',
                    text: `${student.first_name} ${student.last_name} has been deleted.`,
                    icon: 'success',
                    timer: 2000,
                    showConfirmButton: false,
                });
                setStudents((prev) => prev.filter((s) => s.id !== student.id));
                setPagination((prev) => ({
                    ...prev,
                    total: prev.total - 1,
                    totalPages: Math.ceil((prev.total - 1) / prev.limit),
                }));
            }
        });
    };

    if (error) {
        return (
            <div className="alert alert-danger" role="alert">
                {error}
            </div>
        );
    }

    if (!loading && students.length === 0) {
        return (
            <div className="alert alert-info" role="alert">
                No student records found.
            </div>
        );
    }

    return (
        <div>
            {loading && (
                <div className="text-center my-4">
                    <div className="spinner-border text-primary" role="status">
                        <span className="visually-hidden">Loading...</span>
                    </div>
                    <p className="mt-2">Loading students...</p>
                </div>
            )}

            {!loading && (
                <table className="table table-striped table-hover">
                    <thead className="table-dark">
                        <tr>
                            <th>First Name</th>
                            <th>Last Name</th>
                            <th>Email</th>
                            <th>Enrollment Date</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {students.map((student) => (
                            <tr key={student.id}>
                                <td>{student.first_name}</td>
                                <td>{student.last_name}</td>
                                <td>{student.email}</td>
                                <td>{new Date(student.enrollment_date).toLocaleDateString()}</td>
                                <td>
                                    <button
                                        className="btn btn-sm btn-info me-2"
                                        onClick={() => navigate(`/students/${student.id}`)}
                                    >
                                        View
                                    </button>
                                    <button
                                        className="btn btn-sm btn-warning me-2"
                                        onClick={() => navigate(`/students/${student.id}/edit`)}
                                    >
                                        Edit
                                    </button>
                                    <button
                                        className="btn btn-sm btn-danger"
                                        onClick={() => handleDelete(student)}
                                    >
                                        Delete
                                    </button>
                                </td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}

            {pagination.totalPages > 0 && (
                <div className="d-flex justify-content-between align-items-center mt-3">
                    <small className="text-muted">{getRecordRange()}</small>

                    <nav aria-label="Student list pagination">
                        <ul className="pagination mb-0">
                            <li className={`page-item ${pagination.page <= 1 || loading ? 'disabled' : ''}`}>
                                <button
                                    className="page-link"
                                    onClick={handlePreviousPage}
                                    disabled={pagination.page <= 1 || loading}
                                    aria-label="Previous page"
                                >
                                    Previous
                                </button>
                            </li>

                            {getPageNumbers().map((pageNum) => (
                                <li
                                    key={pageNum}
                                    className={`page-item ${pageNum === pagination.page ? 'active' : ''} ${loading ? 'disabled' : ''}`}
                                >
                                    <button
                                        className="page-link"
                                        onClick={() => handlePageClick(pageNum)}
                                        disabled={loading}
                                        aria-label={`Page ${pageNum}`}
                                        aria-current={pageNum === pagination.page ? 'page' : undefined}
                                    >
                                        {pageNum}
                                    </button>
                                </li>
                            ))}

                            <li className={`page-item ${pagination.page >= pagination.totalPages || loading ? 'disabled' : ''}`}>
                                <button
                                    className="page-link"
                                    onClick={handleNextPage}
                                    disabled={pagination.page >= pagination.totalPages || loading}
                                    aria-label="Next page"
                                >
                                    Next
                                </button>
                            </li>
                        </ul>
                    </nav>
                </div>
            )}
        </div>
    );
}

export default StudentList;
