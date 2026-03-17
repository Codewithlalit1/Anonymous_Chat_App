import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function Dashboard() {
  const [link, setLink] = useState('');
  const [joinRoomId, setJoinRoomId] = useState('');
  const navigate = useNavigate();
  const username = localStorage.getItem('username');

  const generateLink = async () => {
    try {
      const res = await axios.get(`${import.meta.env.VITE_BACKEND_URL}/generate-room`);
      const newLink = `${window.location.origin}/chat/${res.data.roomId}`;
      setLink(newLink);
    } catch (error) {
      console.error('Error generating link', error);
    }
  };

  const handleJoinRoom = () => {
    let roomIdToJoin = joinRoomId.trim();
    if (roomIdToJoin.includes('http') || roomIdToJoin.includes('/chat/')) {
      const urlParts = roomIdToJoin.split('/');
      roomIdToJoin = urlParts[urlParts.length - 1];
    }
    if (roomIdToJoin !== '') {
      navigate(`/chat/${roomIdToJoin}`);
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/');
  };

  if (!username) return <p className="card">Please <a href="/">login</a> first.</p>;

  return (
    <div>
      <div className="card" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '15px 30px' }}>
        <h2 style={{ margin: 0 }}>Hello, {username}!</h2>
        <button className="btn btn-danger" style={{ width: 'auto', padding: '8px 15px' }} onClick={handleLogout}>Logout</button>
      </div>
      
      <div className="card">
        <h3>Create a New Chat</h3>
        <p style={{ color: 'gray', fontSize: '14px', marginTop: 0 }}>Generate a secure link to share with a friend.</p>
        <button className="btn" onClick={generateLink}>Generate Chat Link</button>
        
        {link && (
          <div style={{ marginTop: '20px', padding: '15px', backgroundColor: '#f9fafb', borderRadius: '8px', border: '1px dashed #d1d5db' }}>
            <p style={{ margin: '0 0 10px 0', fontWeight: 'bold' }}>Share this link:</p>
            <a href={link} target="_blank" rel="noopener noreferrer" style={{ wordBreak: 'break-all', color: 'var(--primary-color)' }}>{link}</a>
            <p style={{ fontSize: '12px', color: 'gray', marginTop: '10px', marginBottom: 0 }}>
              Room ID: {link.split('/').pop()} 
            </p>
          </div>
        )}
      </div>

      <div className="card">
        <h3>Join an Existing Chat</h3>
        <p style={{ color: 'gray', fontSize: '14px', marginTop: 0 }}>Have a link or a Room ID? Paste it below.</p>
        <div style={{ display: 'flex', gap: '10px' }}>
          <input 
            className="input-field"
            style={{ marginBottom: 0 }}
            type="text" 
            placeholder="Paste Room ID or Link..." 
            value={joinRoomId}
            onChange={(e) => setJoinRoomId(e.target.value)}
            onKeyDown={(e) => { e.key === 'Enter' && handleJoinRoom(); }}
          />
          <button className="btn" style={{ width: 'auto', whiteSpace: 'nowrap' }} onClick={handleJoinRoom}>Join Room</button>
        </div>
      </div>
    </div>
  );
}

export default Dashboard;