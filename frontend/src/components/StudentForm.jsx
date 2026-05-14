import { useState, useEffect } from 'react';

function StudentForm({ student, onSubmit, onCancel }) {
    const [firstName, setFirstName] = useState('');
    const [lastName, setLastName] = useState('');
    const [email, setEmail] = useState('');
    const [dateOfBirth, setDateOfBirth] = useState('');
    const [errors, setErrors] = useState({ firstName: '', lastName: '', email: '', dateOfBirth: '' });

    const isEditMode = student !== null && student !== undefined;

    useEffect(() => {
        if (student) {
            setFirstName(student.first_name || '');
            setLastName(student.last_name || '');
            setEmail(student.email || '');
            setDateOfBirth(student.date_of_birth ? student.date_of_birth.split('T')[0] : '');
        } else {
            setFirstName('');
            setLastName('');
            setEmail('');
            setDateOfBirth('');
        }
        setErrors({ firstName: '', lastName: '', email: '', dateOfBirth: '' });
    }, [student]);

    const validate = () => {
        const newErrors = { firstName: '', lastName: '', email: '', dateOfBirth: '' };
        let isValid = true;

        if (!firstName.trim()) {
            newErrors.firstName = 'First name is required';
            isValid = false;
        }

        if (!lastName.trim()) {
            newErrors.lastName = 'Last name is required';
            isValid = false;
        }

        if (!email.trim()) {
            newErrors.email = 'Email is required';
            isValid = false;
        } else {
            // Check email format: must contain "@" with a "." in the domain part
            const atIndex = email.indexOf('@');
            if (atIndex <= 0 || atIndex === email.length - 1) {
                newErrors.email = 'Please enter a valid email address';
                isValid = false;
            } else {
                const domain = email.slice(atIndex + 1);
                if (!domain.includes('.')) {
                    newErrors.email = 'Please enter a valid email address';
                    isValid = false;
                }
            }
        }

        if (dateOfBirth) {
            const dob = new Date(dateOfBirth);
            const today = new Date();
            today.setHours(0, 0, 0, 0);
            if (dob > today) {
                newErrors.dateOfBirth = 'Date of birth cannot be in the future';
                isValid = false;
            }
        }

        setErrors(newErrors);
        return isValid;
    };

    const handleSubmit = (e) => {
        e.preventDefault();
        if (!validate()) {
            return;
        }
        const formData = {
            first_name: firstName,
            last_name: lastName,
            email: email,
            date_of_birth: dateOfBirth || null,
        };
        onSubmit(formData);
    };

    return (
        <form onSubmit={handleSubmit} noValidate>
            <div className="mb-3">
                <label htmlFor="firstName" className="form-label">
                    First Name
                </label>
                <input
                    type="text"
                    className={`form-control ${errors.firstName ? 'is-invalid' : ''}`}
                    id="firstName"
                    value={firstName}
                    onChange={(e) => {
                        setFirstName(e.target.value);
                        setErrors((prev) => ({ ...prev, firstName: '' }));
                    }}
                    maxLength={50}
                />
                {errors.firstName && (
                    <div className="invalid-feedback">{errors.firstName}</div>
                )}
            </div>

            <div className="mb-3">
                <label htmlFor="lastName" className="form-label">
                    Last Name
                </label>
                <input
                    type="text"
                    className={`form-control ${errors.lastName ? 'is-invalid' : ''}`}
                    id="lastName"
                    value={lastName}
                    onChange={(e) => {
                        setLastName(e.target.value);
                        setErrors((prev) => ({ ...prev, lastName: '' }));
                    }}
                    maxLength={50}
                />
                {errors.lastName && (
                    <div className="invalid-feedback">{errors.lastName}</div>
                )}
            </div>

            <div className="mb-3">
                <label htmlFor="email" className="form-label">
                    Email
                </label>
                <input
                    type="email"
                    className={`form-control ${errors.email ? 'is-invalid' : ''}`}
                    id="email"
                    value={email}
                    onChange={(e) => {
                        setEmail(e.target.value);
                        setErrors((prev) => ({ ...prev, email: '' }));
                    }}
                    maxLength={100}
                />
                {errors.email && (
                    <div className="invalid-feedback">{errors.email}</div>
                )}
            </div>

            <div className="mb-3">
                <label htmlFor="dateOfBirth" className="form-label">
                    Date of Birth
                </label>
                <input
                    type="date"
                    className={`form-control ${errors.dateOfBirth ? 'is-invalid' : ''}`}
                    id="dateOfBirth"
                    value={dateOfBirth}
                    onChange={(e) => {
                        setDateOfBirth(e.target.value);
                        setErrors((prev) => ({ ...prev, dateOfBirth: '' }));
                    }}
                />
                {errors.dateOfBirth && (
                    <div className="invalid-feedback">{errors.dateOfBirth}</div>
                )}
            </div>

            <div className="d-flex gap-2">
                <button type="submit" className="btn btn-primary">
                    {isEditMode ? 'Update Student' : 'Create Student'}
                </button>
                <button
                    type="button"
                    className="btn btn-secondary"
                    onClick={onCancel}
                >
                    Cancel
                </button>
            </div>
        </form>
    );
}

export default StudentForm;
