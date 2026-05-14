import { BrowserRouter as Router, Routes, Route, Link, NavLink } from 'react-router-dom';
import StudentList from './components/StudentList';
import CreateStudent from './pages/CreateStudent';
import EditStudent from './pages/EditStudent';
import StudentDetail from './pages/StudentDetail';

function App() {
  return (
    <Router>
      <nav className="navbar navbar-expand-lg navbar-dark bg-dark mb-4">
        <div className="container">
          <Link className="navbar-brand" to="/">
            Student Management System
          </Link>
          <button
            className="navbar-toggler"
            type="button"
            data-bs-toggle="collapse"
            data-bs-target="#navbarNav"
            aria-controls="navbarNav"
            aria-expanded="false"
            aria-label="Toggle navigation"
          >
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav me-auto">
              <li className="nav-item">
                <NavLink className="nav-link" to="/" end>
                  Students
                </NavLink>
              </li>
            </ul>
            <Link to="/students/create" className="btn btn-outline-light btn-sm">
              Add Student
            </Link>
          </div>
        </div>
      </nav>

      <div className="container">
        <Routes>
          <Route path="/" element={<StudentList />} />
          <Route path="/students/create" element={<CreateStudent />} />
          <Route path="/students/:id" element={<StudentDetail />} />
          <Route path="/students/:id/edit" element={<EditStudent />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
