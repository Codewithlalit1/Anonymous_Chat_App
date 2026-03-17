import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { io } from 'socket.io-client';
import axios from 'axios';

// ✅ CORRECT
const socket = io(import.meta.env.VITE_BACKEND_URL);

function Chat() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const username = localStorage.getItem('username') || 'Guest';

  // --- NEW STATES FOR ACCESS CONTROL ---
  const [roomStatus, setRoomStatus] = useState('connecting'); // connecting, waiting, chatting, denied, kicked, deleted
  const [isOwner, setIsOwner] = useState(false);
  const [waitingUsers, setWaitingUsers] = useState([]);
  const [participants, setParticipants] = useState([]);

  // --- EXISTING MESSAGE STATES ---
  const [messages, setMessages] = useState(() => {
    const savedMessages = sessionStorage.getItem(`chat_${roomId}`);
    return savedMessages ? JSON.parse(savedMessages) : [];
  });
  const [currentMessage, setCurrentMessage] = useState('');
  const [summary, setSummary] = useState(null);
  const [isSummarizing, setIsSummarizing] = useState(false);

  useEffect(() => {
    sessionStorage.setItem(`chat_${roomId}`, JSON.stringify(messages));
  }, [messages, roomId]);

  useEffect(() => {
    // Instead of joining blindly, we "knock"
    socket.emit('request-join', { roomId, username });

    // --- ACCESS CONTROL LISTENERS ---
    socket.on('waiting-for-approval', () => setRoomStatus('waiting'));
    socket.on('join-denied', () => setRoomStatus('denied'));
    socket.on('kicked', () => setRoomStatus('kicked'));
    
    socket.on('room-joined', (data) => {
      setIsOwner(data.isOwner);
      setParticipants(data.participants);
      setRoomStatus('chatting');
    });

    socket.on('room-deleted', () => {
      // Clear the chat history from the browser so no one can read old messages
      sessionStorage.removeItem(`chat_${roomId}`);
      setRoomStatus('deleted');
    });
    
    // --- ADMIN LISTENERS ---
    socket.on('waiting-list-update', (list) => setWaitingUsers(list));
    socket.on('participants-update', (list) => setParticipants(list));

    socket.on('guest-knocked', (guestName) => {
        alert(`🔔 Notification: ${guestName} is waiting to join the chat! Check your Admin Panel to admit them.`);
    });

    // --- MESSAGE LISTENERS ---
    socket.on('receive-message', (data) => {
      setMessages((prev) => [...prev, data]);
      socket.emit('mark-read', { roomId, messageId: data.id });
    });

    socket.on('message-read', (readMessageId) => {
      setMessages((prevMessages) => 
        prevMessages.map((msg) => msg.id === readMessageId ? { ...msg, status: 'read' } : msg)
      );
    });

    return () => {
      socket.off('waiting-for-approval');
      socket.off('join-denied');
      socket.off('kicked');
      socket.off('room-joined');
      socket.off('room-deleted'); // Added cleanup here
      socket.off('waiting-list-update');
      socket.off('participants-update');
      socket.off('receive-message');
      socket.off('message-read');
      socket.off('guest-knocked');
    };
  }, [roomId, username]);

  // --- ACTIONS ---
  const sendMessage = async () => {
    if (currentMessage.trim() !== '') {
      const messageData = { 
        id: Date.now().toString(), roomId, message: currentMessage, sender: username, status: 'sent' 
      };
      socket.emit('send-message', { roomId, messageData });
      setMessages((prev) => [...prev, messageData]);
      setCurrentMessage('');
    }
  };

  // --- AI ACTIONS ---
  const generateSummary = async () => {
    if (messages.length === 0) return alert("Chat is empty!");
    
    setIsSummarizing(true);
    try {
      const res = await axios.post(`${import.meta.env.VITE_BACKEND_URL}/summarize-chat`, { messages });
      setSummary(res.data.summary);
    } catch (error) {
      console.error("Error summarizing:", error);
      alert("Failed to generate summary.");
    } finally {
      setIsSummarizing(false);
    }
  };

  const admitUser = (guestId) => socket.emit('admit-user', { roomId, guestId });
  const denyUser = (guestId) => socket.emit('deny-user', { roomId, guestId });
  const kickUser = (guestId) => socket.emit('kick-user', { roomId, guestId });
  
  // Added Delete Room Action
  const deleteRoom = () => {
    if (window.confirm("Are you sure you want to permanently delete this chat room? This will kick everyone out immediately.")) {
      socket.emit('delete-room', { roomId });
    }
  };

  // --- RENDER BLOCKING SCREENS ---
  if (roomStatus === 'connecting') return <div className="card" style={{ textAlign: 'center' }}>Connecting to server...</div>;
  if (roomStatus === 'waiting') return <div className="card" style={{ textAlign: 'center' }}><h3>Waiting Room</h3><p>Waiting for the host to let you in...</p></div>;
  if (roomStatus === 'denied') return <div className="card" style={{ textAlign: 'center', color: 'red' }}><h3>Access Denied</h3><p>The host declined your request.</p><button className="btn" onClick={() => navigate('/dashboard')}>Go Back</button></div>;
  if (roomStatus === 'kicked') return <div className="card" style={{ textAlign: 'center', color: 'red' }}><h3>Removed</h3><p>You have been removed from the chat.</p><button className="btn" onClick={() => navigate('/dashboard')}>Go Back</button></div>;
  
  // Added Deleted Screen
  if (roomStatus === 'deleted') return (
    <div className="card" style={{ textAlign: 'center', color: 'red' }}>
      <h3>Room Closed</h3>
      <p>This chat room has been permanently deleted by the host.</p>
      <button className="btn" onClick={() => navigate('/dashboard')}>Back to Dashboard</button>
    </div>
  );

  // --- RENDER MAIN CHAT UI ---
  // --- RENDER MAIN CHAT UI ---
  return (
    <div style={{ display: 'flex', gap: '20px', maxWidth: '900px', margin: '0 auto', alignItems: 'flex-start' }}>
      
      {/* MAIN CHAT AREA */}
      <div className="card" style={{ padding: '20px', flex: 2, margin: 0 }}>
        
        {/* Chat Header */}
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '15px' }}>
          <div>
            <h3 style={{ margin: 0 }}>Live Chat {isOwner && '(Host)'}</h3>
            <span style={{ fontSize: '12px', color: 'gray' }}>ID: {roomId?.substring(0, 8)}...</span>
          </div>
          <div style={{ display: 'flex', gap: '10px' }}>
            {/* NEW AI BUTTON */}
            <button 
              className="btn" 
              style={{ width: 'auto', marginTop: 0, padding: '6px 12px', backgroundColor: '#8b5cf6', border: 'none' }} 
              onClick={generateSummary}
              disabled={isSummarizing}
            >
              {isSummarizing ? 'Thinking...' : '✨ Summarize Chat'}
            </button>
            <button className="btn btn-secondary" style={{ width: 'auto', marginTop: 0, padding: '6px 12px' }} onClick={() => navigate('/dashboard')}>Leave</button>
          </div>
        </div>

        {/* NEW AI SUMMARY DISPLAY BOX */}
        {summary && (
          <div style={{ backgroundColor: '#f3e8ff', border: '1px solid #d8b4fe', padding: '15px', borderRadius: '8px', marginBottom: '15px' }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px' }}>
              <strong style={{ color: '#6b21a8' }}>✨ AI Summary</strong>
              <button onClick={() => setSummary(null)} style={{ background: 'none', border: 'none', cursor: 'pointer', color: '#6b21a8', fontSize: '16px', fontWeight: 'bold' }}>✖</button>
            </div>
            {/* We use a pre tag to keep the markdown formatting from Gemini looking nice */}
            <pre style={{ margin: 0, whiteSpace: 'pre-wrap', fontFamily: 'inherit', fontSize: '14px', color: '#4c1d95', lineHeight: '1.5' }}>
              {summary}
            </pre>
          </div>
        )}

        {/* Chat Messages */}
        <div className="chat-window">
          {messages.map((msg) => {
            const isMine = msg.sender === username;
            return (
              <div key={msg.id} className={`message-wrapper ${isMine ? 'message-mine' : 'message-theirs'}`}>
                {!isMine && <span className="sender-name">{msg.sender}</span>}
                <div className="message-bubble">
                  {msg.message}
                  {isMine && (
                    <div className="message-meta">
                      <span className={`tick ${msg.status === 'read' ? 'tick-read' : 'tick-sent'}`}>
                        {msg.status === 'read' ? '✓✓' : '✓'}
                      </span>
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
        
        {/* Chat Input */}
        <div className="chat-input-area">
          <input className="input-field" style={{ marginBottom: 0 }} type="text" value={currentMessage} placeholder="Type your message..." onChange={(e) => setCurrentMessage(e.target.value)} onKeyDown={(e) => { e.key === 'Enter' && sendMessage(); }} />
          <button className="btn" style={{ width: '100px' }} onClick={sendMessage}>Send</button>
        </div>
      </div>

      {/* ADMIN PANEL (ONLY SHOWS FOR OWNER) */}
      {isOwner && (
        <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '20px' }}>
          
          <div className="card" style={{ padding: '15px', margin: 0, border: '1px solid #ef4444' }}>
            <h4 style={{ marginTop: 0, color: '#ef4444', borderBottom: '1px solid #fee2e2', paddingBottom: '10px' }}>Danger Zone</h4>
            <button 
              className="btn btn-danger" 
              onClick={deleteRoom}
            >
              Permanently Delete Room
            </button>
          </div>

          <div className="card" style={{ padding: '15px', margin: 0 }}>
            <h4 style={{ marginTop: 0, borderBottom: '1px solid #e5e7eb', paddingBottom: '10px' }}>Waiting Room ({waitingUsers.length})</h4>
            {waitingUsers.length === 0 ? <p style={{ fontSize: '13px', color: 'gray' }}>No one is waiting.</p> : null}
            {waitingUsers.map(user => (
              <div key={user.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', fontSize: '14px' }}>
                <span>{user.username}</span>
                <div style={{ display: 'flex', gap: '5px' }}>
                  <button onClick={() => admitUser(user.id)} style={{ backgroundColor: '#10b981', color: 'white', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>Admit</button>
                  <button onClick={() => denyUser(user.id)} style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>Deny</button>
                </div>
              </div>
            ))}
          </div>

          <div className="card" style={{ padding: '15px', margin: 0 }}>
            <h4 style={{ marginTop: 0, borderBottom: '1px solid #e5e7eb', paddingBottom: '10px' }}>Participants ({participants.length})</h4>
            {participants.map(user => (
              <div key={user.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '10px', fontSize: '14px' }}>
                <span>{user.username} {user.id === socket.id ? '(You)' : ''}</span>
                {user.id !== socket.id && (
                  <button onClick={() => kickUser(user.id)} style={{ backgroundColor: '#ef4444', color: 'white', border: 'none', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>Kick</button>
                )}
              </div>
            ))}
          </div>

        </div>
      )}
    </div>
  );
}


export default Chat;