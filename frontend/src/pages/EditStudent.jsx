import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import StudentForm from '../components/StudentForm';
import StudentMarks from '../components/StudentMarks';
import { getStudent, updateStudent } from '../services/api';

function EditStudent() {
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
                setError('Failed to load student data.');
                setLoading(false);
            }
        };
        fetchStudent();
    }, [id]);

    const handleSubmit = async (formData) => {
        try {
            await updateStudent(id, formData);
            await Swal.fire({
                icon: 'success',
                title: 'Success',
                text: 'Student updated successfully',
            });
            navigate('/');
        } catch (error) {
            Swal.fire({
                icon: 'error',
                title: 'Error',
                text: error.response?.data?.error || 'An error occurred',
            });
        }
    };

    const handleCancel = () => {
        navigate('/');
    };

    if (loading) {
        return (
            <div className="text-center my-4">
                <div className="spinner-border text-primary" role="status">
                    <span className="visually-hidden">Loading...</span>
                </div>
                <p className="mt-2">Loading student data...</p>
            </div>
        );
    }

    if (error) {
        return (
            <div className="alert alert-danger" role="alert">
                {error}
            </div>
        );
    }

    return (
        <div>
            <h2 className="mb-3">Edit Student</h2>
            <StudentForm student={student} onSubmit={handleSubmit} onCancel={handleCancel} />
            <hr className="my-4" />
            <StudentMarks studentId={id} />
        </div>
    );
}

export default EditStudent;
