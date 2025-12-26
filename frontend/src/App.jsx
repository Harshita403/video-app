import { useState, useEffect } from 'react';
import axios from 'axios';
import io from 'socket.io-client';

const API_URL = 'http://localhost:5000';
const socket = io(API_URL);

function App() {
  const [token, setToken] = useState(localStorage.getItem('token'));
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [isRegister, setIsRegister] = useState(false);
  const [videos, setVideos] = useState([]);
  const [file, setFile] = useState(null);
  const [uploading, setUploading] = useState(false);

  useEffect(() => {
    if (token) {
      fetchVideos();
      socket.on('videoStatusUpdate', (updatedVideo) => {
        setVideos(prev => prev.map(v => 
          v._id === updatedVideo.id ? { ...v, status: updatedVideo.status } : v
        ));
      });
    }
    return () => socket.off('videoStatusUpdate');
  }, [token]);

  const handleAuth = async (e) => {
    e.preventDefault();
    try {
      const endpoint = isRegister ? '/register' : '/login';
      const res = await axios.post(`${API_URL}${endpoint}`, { username, password });
      if (isRegister) {
        alert("Registration Successful! Please Login.");
        setIsRegister(false);
      } else {
        localStorage.setItem('token', res.data.token);
        setToken(res.data.token);
      }
    } catch (err) { alert(err.response?.data?.error || "Auth Failed"); }
  };

  const logout = () => { localStorage.removeItem('token'); setToken(null); setVideos([]); };

  const fetchVideos = async () => {
    try {
      const res = await axios.get(`${API_URL}/videos`, { headers: { Authorization: token } });
      setVideos(res.data);
    } catch (err) { console.error("Error fetching videos"); }
  };

  const handleUpload = async () => {
    if (!file) return alert("Select a video file!");
    const formData = new FormData();
    formData.append('video', file);
    setUploading(true);
    try {
      const res = await axios.post(`${API_URL}/upload`, formData, {
        headers: { 'Content-Type': 'multipart/form-data', Authorization: token }
      });
      setVideos([res.data, ...videos]);
      setFile(null);
      alert("Upload Started!");
    } catch (err) { alert("Upload Failed"); }
    setUploading(false);
  };

  if (!token) {
    return (
      <div className="container" style={{display:'flex', justifyContent:'center', marginTop:'50px'}}>
        <div className="upload-box" style={{maxWidth:'400px'}}>
          <h1>🔐 {isRegister ? 'Register' : 'Login'}</h1>
          <form onSubmit={handleAuth} style={{display:'flex', flexDirection:'column', gap:'10px'}}>
            <input type="text" placeholder="Username" onChange={e=>setUsername(e.target.value)} style={{padding:'10px'}} required/>
            <input type="password" placeholder="Password" onChange={e=>setPassword(e.target.value)} style={{padding:'10px'}} required/>
            <button type="submit" style={{padding:'10px'}}>{isRegister ? 'Sign Up' : 'Login'}</button>
          </form>
          <p onClick={() => setIsRegister(!isRegister)} style={{cursor:'pointer', color:'blue', marginTop:'10px'}}>
            {isRegister ? 'Have an account? Login' : 'New? Register Here'}
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="container">
      <div style={{display:'flex', justifyContent:'space-between'}}>
        <h1>🚀 Pulse Dashboard</h1>
        <button onClick={logout} style={{background:'red'}}>Logout</button>
      </div>
      <div className="upload-box">
        <input type="file" onChange={e => setFile(e.target.files[0])} />
        <button onClick={handleUpload} disabled={uploading}>{uploading ? 'Wait...' : 'Upload'}</button>
      </div>
      <div className="video-grid">
        {videos.map((video) => (
          <div key={video._id} className="video-card">
            <h3>{video.filename}</h3>
            <span className={`badge ${video.status}`}>{video.status}</span>
            {video.status === 'safe' && <video controls src={`${API_URL}/stream/${video._id}`} width="100%" />}
          </div>
        ))}
      </div>
    </div>
  );
}

export default App;