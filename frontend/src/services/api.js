import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

const api = axios.create({
    baseURL: API_BASE_URL,
});

export const getStudents = (page = 1, limit = 10) => api.get(`/students?page=${page}&limit=${limit}`);
export const getStudent = (id) => api.get(`/students/${id}`);
export const createStudent = (data) => api.post('/students', data);
export const updateStudent = (id, data) => api.put(`/students/${id}`, data);
export const deleteStudent = (id) => api.delete(`/students/${id}`);
export const createMark = (studentId, data) => api.post(`/students/${studentId}/marks`, data);
export const updateMark = (markId, data) => api.put(`/marks/${markId}`, data);
export const deleteMark = (markId) => api.delete(`/marks/${markId}`);

export default api;
