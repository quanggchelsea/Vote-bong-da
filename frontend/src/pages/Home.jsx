import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { Calendar, MapPin, AlignLeft, ArrowRight } from 'lucide-react';

export default function Home() {
  const { socket, isConnected } = useSocket();
  const navigate = useNavigate();
  
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    time: '',
    location: ''
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.title.trim()) return;
    if (!socket || !isConnected) {
      alert("Not connected to server yet. Please wait a moment.");
      return;
    }

    setIsSubmitting(true);
    socket.emit('create-room', formData, (response) => {
      setIsSubmitting(false);
      if (response.success) {
        navigate(`/room/${response.roomId}`);
      } else {
        alert("Failed to create room.");
      }
    });
  };

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  return (
    <div className="container">
      <div className="text-center mb-4 mt-4">
        <h1>VoteNow</h1>
        <p>Real-time group decisions made simple.</p>
      </div>

      <div className="card">
        <h2 className="mb-2">Create a new vote</h2>
        <form onSubmit={handleSubmit}>
          <div className="input-group">
            <label className="input-label" htmlFor="title">Title (e.g., Đi đá bóng thứ 4)</label>
            <input 
              id="title"
              name="title"
              type="text" 
              className="input" 
              placeholder="What are we voting on?"
              value={formData.title}
              onChange={handleChange}
              required
              autoFocus
            />
          </div>
          
          <div className="input-group">
            <label className="input-label" htmlFor="description">
              <span className="flex items-center gap-2"><AlignLeft size={16}/> Description (Optional)</span>
            </label>
            <textarea 
              id="description"
              name="description"
              className="input" 
              placeholder="Any extra details?"
              rows="2"
              style={{fontFamily: 'inherit', resize: 'vertical'}}
              value={formData.description}
              onChange={handleChange}
            />
          </div>

          <div className="flex gap-4 mb-2" style={{flexWrap: 'wrap'}}>
            <div className="input-group w-full" style={{flex: 1}}>
              <label className="input-label" htmlFor="time">
                <span className="flex items-center gap-2"><Calendar size={16}/> Time</span>
              </label>
              <input 
                id="time"
                name="time"
                type="text" 
                className="input" 
                placeholder="e.g., 19:00"
                value={formData.time}
                onChange={handleChange}
              />
            </div>
            
            <div className="input-group w-full" style={{flex: 1}}>
              <label className="input-label" htmlFor="location">
                <span className="flex items-center gap-2"><MapPin size={16}/> Location</span>
              </label>
              <input 
                id="location"
                name="location"
                type="text" 
                className="input" 
                placeholder="e.g., Sân ABC"
                value={formData.location}
                onChange={handleChange}
              />
            </div>
          </div>

          <button 
            type="submit" 
            className="btn btn-primary btn-block mt-2"
            disabled={isSubmitting || !formData.title.trim()}
          >
            Create Session <ArrowRight size={18}/>
          </button>
        </form>
      </div>
    </div>
  );
}
