import { useNavigate } from 'react-router-dom';
import Swal from 'sweetalert2';
import StudentForm from '../components/StudentForm';
import { createStudent } from '../services/api';

function CreateStudent() {
    const navigate = useNavigate();

    const handleSubmit = async (formData) => {
        try {
            await createStudent(formData);
            await Swal.fire({
                icon: 'success',
                title: 'Success',
                text: 'Student created successfully',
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

    return (
        <div>
            <h2 className="mb-3">Create Student</h2>
            <StudentForm student={null} onSubmit={handleSubmit} onCancel={handleCancel} />
        </div>
    );
}

export default CreateStudent;
