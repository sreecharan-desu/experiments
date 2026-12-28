import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { useState } from 'react';
import Login from './components/Login';
import Dashboard from './components/Dashboard';

const App: React.FC = () => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));

  return (
    <Router>
      <Routes>
        <Route path="/" element={token ? <Dashboard token={token} setToken={setToken} /> : <Login setToken={setToken} />} />
        <Route path="/dashboard" element={token ? <Dashboard token={token} setToken={setToken} /> : <Login setToken={setToken} />} />
      </Routes>
    </Router>
  );
};

export default App;