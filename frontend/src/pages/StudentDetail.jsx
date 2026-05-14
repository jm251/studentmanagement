import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { getStudent } from '../services/api';

function StudentDetail() {
    const { id } = useParams();
    const navigate = useNavigate();
    const [student, setStudent] = useState(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchStudent = async () => {
            try {
                const response = await getStudent(id);
                setStudent(response.data);
                setLoading(false);
            } catch (err) {
                if (err.response?.status === 404) {
                    setError('Student not found.');
                } else {
                    setError('Failed to load student data.');
                }
                setLoading(false);
            }
        };
        fetchStudent();
    }, [id]);

    if (loading) {
        return (
            <div className="text-center my-4">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-2">Loading student details...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div>
                <div className="alert alert-danger" role="alert">
                    {error}
                </div>
                <Link to="/" className="btn btn-secondary">
                    Back to List
                </Link>
            </div>
        );
    }

    const marks = student.marks || [];

    return (
        <div>
            <div className="d-flex justify-content-between align-items-center mb-3">
                <h2>Student Details</h2>
                <div className="d-flex gap-2">
                    <button
                        className="btn btn-warning"
                        onClick={() => navigate(`/students/${id}/edit`)}
                    >
                        Edit
                    </button>
                    <Link to="/" className="btn btn-secondary">
                        Back to List
                    </Link>
                </div>
            </div>

            <div className="card mb-4">
                <div className="card-body">
                    <h5 className="card-title">
                        {student.first_name} {student.last_name}
                    </h5>
                    <div className="row">
                        <div className="col-md-6">
                            <p className="mb-1">
                                <strong>Email:</strong> {student.email}
                            </p>
                            <p className="mb-1">
                                <strong>Date of Birth:</strong>{' '}
                                {student.date_of_birth
                                    ? new Date(student.date_of_birth).toLocaleDateString()
                                    : 'N/A'}
                            </p>
                        </div>
                        <div className="col-md-6">
                            <p className="mb-1">
                                <strong>Enrollment Date:</strong>{' '}
                                {new Date(student.enrollment_date).toLocaleDateString()}
                            </p>
                            <p className="mb-1">
                                <strong>Student ID:</strong> {student.id}
                            </p>
                        </div>
                    </div>
                </div>
            </div>

            <h4 className="mb-3">Marks</h4>
            {marks.length === 0 ? (
                <p className="text-muted">No marks recorded for this student.</p>
            ) : (
                <table className="table table-bordered table-hover">
                    <thead className="table-light">
                        <tr>
                            <th>Subject</th>
                            <th>Marks</th>
                        </tr>
                    </thead>
                    <tbody>
                        {marks.map((mark) => (
                            <tr key={mark.id}>
                                <td>{mark.subject}</td>
                                <td>{mark.marks}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            )}
        </div>
    );
}

export default StudentDetail;
