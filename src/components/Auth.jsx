import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import axios from 'axios';

function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    const endpoint = isLogin ? '/login' : '/register';
    
    try {
      const res = await axios.post(`${import.meta.env.VITE_BACKEND_URL}${endpoint}`, { username, password });
      if (isLogin) {
        localStorage.setItem('token', res.data.token);
        localStorage.setItem('username', res.data.username);
        navigate('/dashboard');
      } else {
        alert('Registered! Please login.');
        setIsLogin(true);
      }
    } catch (error) {
      alert('Authentication failed. Please check your credentials.');
    }
  };

  return (
    <div className="card">
      <h2 style={{ textAlign: 'center' }}>{isLogin ? 'Welcome Back' : 'Create Account'}</h2>
      <form onSubmit={handleSubmit}>
        <input 
          className="input-field"
          type="text" 
          placeholder="Username" 
          value={username} 
          onChange={(e) => setUsername(e.target.value)} 
          required 
        />
        <input 
          className="input-field"
          type="password" 
          placeholder="Password" 
          value={password} 
          onChange={(e) => setPassword(e.target.value)} 
          required 
        />
        <button className="btn" type="submit">{isLogin ? 'Login' : 'Sign Up'}</button>
      </form>
      <button 
        className="btn btn-secondary" 
        onClick={() => setIsLogin(!isLogin)}
      >
        Switch to {isLogin ? 'Register' : 'Login'}
      </button>
    </div>
  );
}

export default Auth;