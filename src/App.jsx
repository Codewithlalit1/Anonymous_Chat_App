import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Auth from './components/Auth.jsx';
import Dashboard from './components/Dashboard.jsx';
import Chat from './components/Chat.jsx';

function App() {
  return (
    <Router>
      <div style={{ padding: '20px', fontFamily: 'sans-serif' }}>
        <Routes>
          <Route path="/" element={<Auth />} />
          <Route path="/dashboard" element={<Dashboard />} />
          <Route path="/chat/:roomId" element={<Chat />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;