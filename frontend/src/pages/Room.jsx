import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useSocket } from '../context/SocketContext';
import { Check, X, HelpCircle, Share2, Settings, Users, ArrowLeft, Trash2, Power } from 'lucide-react';

export default function Room() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { socket, isConnected } = useSocket();
  
  const [room, setRoom] = useState(null);
  const [username, setUsername] = useState('');
  const [hasJoined, setHasJoined] = useState(false);
  const [isJoining, setIsJoining] = useState(false);
  const [error, setError] = useState('');
  const [showAdminMenu, setShowAdminMenu] = useState(false);

  useEffect(() => {
    if (!socket || !isConnected) return;

    socket.on('room-updated', (updatedRoom) => {
      // Check if we were removed from the room by the host
      if (hasJoined && !updatedRoom.participants[socket.id]) {
        alert("You have been removed from the room.");
        navigate('/');
        return;
      }
      setRoom(updatedRoom);
    });
    
    socket.on('kicked-from-room', () => {
      alert("You have been removed by the host.");
      navigate('/');
    });

    return () => {
      socket.off('room-updated');
      socket.off('kicked-from-room');
    };
  }, [socket, isConnected, hasJoined, navigate]);

  const handleJoin = (e) => {
    e.preventDefault();
    if (!username.trim() || !socket || !isConnected) return;
    
    setIsJoining(true);
    socket.emit('join-room', { roomId, username: username.trim() }, (res) => {
      setIsJoining(false);
      if (res.success) {
        setRoom(res.room);
        setHasJoined(true);
        setError('');
      } else {
        setError(res.message || 'Failed to join room');
      }
    });
  };

  const handleVote = (voteValue) => {
    if (!socket || !room?.isOpen) return;
    socket.emit('vote', { roomId, vote: voteValue });
  };

  const handleCopyLink = () => {
    navigator.clipboard.writeText(window.location.href);
    alert('Link copied to clipboard!');
  };

  const isHost = room && socket && room.hostId === socket.id;
  const myVote = room && socket && room.participants[socket.id]?.vote;
  
  const participantsList = room ? Object.values(room.participants) : [];
  
  // Calculate results for the bars
  const totalVotes = participantsList.filter(p => p.vote !== null).length;
  const counts = { 'Yes': 0, 'No': 0, 'Maybe': 0 };
  participantsList.forEach(p => {
    if (p.vote) counts[p.vote]++;
  });

  const getPercentage = (count) => {
    return totalVotes === 0 ? 0 : Math.round((count / totalVotes) * 100);
  };

  // If waiting for data after joining
  if (!room && hasJoined) {
    return <div className="container text-center mt-4">Loading Real-time Room Data...</div>;
  }

  // Join Modal Display
  if (!hasJoined) {
    return (
      <div className="modal-overlay">
        <div className="card modal-content text-center">
          <h2 className="mb-2">Join Vote</h2>
          <p className="mb-4 text-muted">Enter your name to join room <strong>{roomId}</strong></p>
          
          <form onSubmit={handleJoin}>
            <div className="input-group">
              <input 
                type="text" 
                className="input text-center" 
                placeholder="Your Name"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                required
                autoFocus
              />
            </div>
            {error && <p style={{color: 'var(--danger)', marginBottom: '1rem'}}>{error}</p>}
            <button 
              type="submit" 
              className="btn btn-primary btn-block"
              disabled={isJoining || !username.trim() || !isConnected}
            >
              {isJoining ? 'Joining Server...' : 'Join Room'}
            </button>
          </form>
          <div className="mt-4">
            <button className="btn btn-outline btn-sm" onClick={() => navigate('/')}>
              <ArrowLeft size={16}/> Back Home
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container pb-4">
      {/* Header controls */}
      <div className="flex justify-between items-center mb-4">
        <div>
          <button className="icon-btn" onClick={() => navigate('/')} title="Go Home">
            <ArrowLeft size={20}/>
          </button>
        </div>
        <div className="flex gap-2">
          {isHost && (
            <button className="icon-btn" onClick={() => setShowAdminMenu(!showAdminMenu)} title="Host Settings">
              <Settings size={20}/>
            </button>
          )}
          <button className="icon-btn" onClick={handleCopyLink} title="Share Link">
            <Share2 size={20}/>
          </button>
        </div>
      </div>

      {/* Admin Panel */}
      {showAdminMenu && isHost && (
        <div className="card mb-4" style={{borderColor: 'var(--text-main)'}}>
          <h3 className="mb-2 flex items-center gap-2"><Settings size={18}/> Host Controls</h3>
          <div className="flex gap-2" style={{flexWrap: 'wrap'}}>
            <button 
              className="btn btn-outline btn-sm"
              onClick={() => {
                if(window.confirm('Are you sure you want to reset all votes?')) {
                  socket.emit('reset-votes', { roomId });
                }
              }}
            >
              <Trash2 size={16}/> Reset Votes
            </button>
            {room.isOpen ? (
              <button 
                className="btn btn-danger btn-sm"
                onClick={() => {
                  if(window.confirm('Are you sure you want to close voting?')) {
                    socket.emit('close-voting', { roomId });
                  }
                }}
              >
                <Power size={16}/> Close Voting
              </button>
            ) : (
              <span className="badge">Voting Closed</span>
            )}
          </div>
        </div>
      )}

      {/* Title & Details */}
      <div className="mb-4">
        <div className="flex justify-between">
          <h1 style={{fontSize: '2rem'}}>{room.title}</h1>
          {!room.isOpen && <span className="badge" style={{color: 'var(--danger)', height: 'fit-content', marginTop: '0.5rem'}}>Closed</span>}
        </div>
        {room.description && <p className="mb-2">{room.description}</p>}
        
        <div className="flex gap-4 mt-2" style={{color: 'var(--text-muted)', fontSize: '0.875rem'}}>
          {room.time && (
            <div className="flex items-center gap-1">
              <Calendar size={14}/> {room.time}
            </div>
          )}
          {room.location && (
            <div className="flex items-center gap-1">
              <MapPin size={14}/> {room.location}
            </div>
          )}
        </div>
      </div>

      {/* Voting Area */}
      <div className="card mb-4" style={{opacity: room.isOpen ? 1 : 0.6, pointerEvents: room.isOpen ? 'auto' : 'none'}}>
        <h3 className="text-center mb-1">Make your choice</h3>
        <p className="text-center mb-4" style={{fontSize: '0.875rem', color: 'var(--text-muted)'}}>Votes sync instantly</p>
        
        <div className="vote-grid">
          <button 
            className={`vote-btn ${myVote === 'Yes' ? 'selected' : ''}`}
            onClick={() => handleVote('Yes')}
          >
            <Check size={24}/>
            Yes
          </button>
          <button 
            className={`vote-btn ${myVote === 'No' ? 'selected' : ''}`}
            onClick={() => handleVote('No')}
          >
            <X size={24}/>
            No
          </button>
          <button 
            className={`vote-btn ${myVote === 'Maybe' ? 'selected' : ''}`}
            onClick={() => handleVote('Maybe')}
          >
            <HelpCircle size={24}/>
            Maybe
          </button>
        </div>
      </div>

      {/* Live Results Bar chart */}
      <div className="card mb-4">
        <h3 className="mb-4">Live Results ({totalVotes} votes)</h3>
        
        <div className="progress-wrapper">
          <div className="progress-header">
            <span>Yes</span>
            <span>{counts['Yes']} ({getPercentage(counts['Yes'])}%)</span>
          </div>
          <div className="progress-bar-bg">
            <div className="progress-bar-fill" style={{width: `${getPercentage(counts['Yes'])}%`}}></div>
          </div>
        </div>
        
        <div className="progress-wrapper">
          <div className="progress-header">
            <span>No</span>
            <span>{counts['No']} ({getPercentage(counts['No'])}%)</span>
          </div>
          <div className="progress-bar-bg">
            <div className="progress-bar-fill" style={{width: `${getPercentage(counts['No'])}%`, background: 'var(--danger)'}}></div>
          </div>
        </div>
        
        <div className="progress-wrapper">
          <div className="progress-header">
            <span>Maybe</span>
            <span>{counts['Maybe']} ({getPercentage(counts['Maybe'])}%)</span>
          </div>
          <div className="progress-bar-bg">
            <div className="progress-bar-fill" style={{width: `${getPercentage(counts['Maybe'])}%`, background: 'var(--text-muted)'}}></div>
          </div>
        </div>
      </div>

      {/* Participants Feed */}
      <div>
        <h3 className="mb-2 flex items-center gap-2"><Users size={18}/> Participants ({participantsList.length})</h3>
        <div>
          {participantsList.map(p => (
            <div key={p.id} className="list-item">
              <div className="flex items-center gap-2">
                <div className="avatar" data-color={(p.name.length % 3) + 1}>
                  {p.name.substring(0,2).toUpperCase()}
                </div>
                <div>
                  <div style={{fontWeight: 600}}>
                    {p.name} {p.id === socket.id && '(You)'} {room.hostId === p.id && '👑'}
                  </div>
                  <div style={{fontSize: '0.75rem', color: 'var(--text-muted)'}}>
                    {p.vote ? `Voted: ${p.vote}` : 'Thinking...'}
                  </div>
                </div>
              </div>
              
              {isHost && p.id !== socket.id && (
                <button 
                  className="icon-btn" 
                  style={{color: 'var(--danger)'}}
                  onClick={() => {
                    if(window.confirm(`Remove ${p.name}?`)) socket.emit('remove-participant', { roomId, participantId: p.id });
                  }}
                  title="Remove User"
                >
                  <X size={16}/>
                </button>
              )}
            </div>
          ))}
          {participantsList.length === 0 && (
            <p className="text-center py-4" style={{color: 'var(--text-muted)'}}>It's quiet here. Share the link to invite your friends!</p>
          )}
        </div>
      </div>

    </div>
  );
}
