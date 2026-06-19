import React, { useState, useEffect } from 'react';
import { Video, VideoOff, Mic, MicOff, Monitor, PhoneOff, Users, Radio, Activity, AlertCircle } from 'lucide-react';
import { CallSession, User } from '../types';

interface VideoConferenceProps {
  session: CallSession;
  currentUser: User;
  onHangup: () => void;
  idPrefix: string;
}

export default function VideoConference({ session, currentUser, onHangup, idPrefix }: VideoConferenceProps) {
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [screenSharing, setScreenSharing] = useState(false);
  const [allUsers, setAllUsers] = useState<User[]>([]);
  const [audioMeter, setAudioMeter] = useState(0);

  // Fetch all users to resolve names and avatars
  useEffect(() => {
    fetch('/api/users')
      .then((res) => res.json())
      .then((data) => setAllUsers(data))
      .catch((e) => console.error('Error fetching user database metadata', e));
  }, []);

  // Audio meter visualizer simulation
  useEffect(() => {
    if (!micOn) {
      setAudioMeter(0);
      return;
    }
    const interval = setInterval(() => {
      setAudioMeter(Math.floor(Math.random() * 80) + 10);
    }, 300);
    return () => clearInterval(interval);
  }, [micOn]);

  const resolveAvatar = (userId: string) => {
    const userObj = allUsers.find((u) => u.id === userId);
    if (userObj) return userObj.avatar;
    if (userId === currentUser.id) return currentUser.avatar;
    return 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150';
  };

  const resolveName = (userId: string) => {
    const userObj = allUsers.find((u) => u.id === userId);
    if (userObj) return userObj.name;
    if (userId === currentUser.id) return `${currentUser.name} (You)`;
    return 'Team Participant';
  };

  return (
    <div className="flex flex-col h-full bg-slate-900/50 backdrop-blur-xl rounded-2xl border border-white/10 overflow-hidden" id={`${idPrefix}-audio-video-room`}>
      {/* Header bar */}
      <div className="p-4 bg-slate-950/40 border-b border-white/5 flex items-center justify-between">
        <div>
          <span className="text-[10px] uppercase font-bold tracking-widest text-emerald-400 flex items-center gap-1">
            <Radio className="w-3 h-3 animate-pulse" />
            Live Encrypted Connection (WebRTC Peer Link)
          </span>
          <h2 className="text-sm font-bold text-white mt-0.5">
            Aether Space Conference Session
          </h2>
        </div>
        <div className="flex gap-2">
          <div className="px-2.5 py-1 rounded-lg bg-slate-800 border border-white/5 text-[10px] text-slate-300 font-mono flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5 text-blue-400" />
            <span>{session.participants.length} Participant(s)</span>
          </div>
          <div className="px-2.5 py-1 rounded-lg bg-emerald-950/30 border border-emerald-500/20 text-[10px] text-emerald-400 font-mono flex items-center gap-1.5">
            <Activity className="w-3.5 h-3.5" />
            <span>90ms latency</span>
          </div>
        </div>
      </div>

      {/* Main grids container for participant feeds */}
      <div className="flex-1 p-4 bg-slate-950 grid grid-cols-1 md:grid-cols-2 gap-4 items-center justify-center min-h-[320px] overflow-y-auto">
        
        {/* Local Stream feed (Self) */}
        <div className="relative aspect-video rounded-xl bg-slate-900 border border-white/10 overflow-hidden group shadow-lg">
          {camOn ? (
            <div className="absolute inset-0 bg-gradient-to-tr from-blue-900/40 to-slate-950/20 flex items-center justify-center">
              {/* High-quality styled dynamic CSS video scanner effect */}
              <div className="absolute inset-0 bg-radial-gradient from-transparent to-black/30 pointer-events-none" />
              <div className="w-20 h-20 rounded-full border-4 border-teal-500/30 overflow-hidden relative shadow-lg">
                <img src={currentUser.avatar} alt="You" className="w-full h-full object-cover" />
              </div>
              <div className="absolute top-4 right-4 bg-teal-500/20 text-teal-400 text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border border-teal-500/30 backdrop-blur-md">
                Live Video Feed
              </div>
            </div>
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
              <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 border border-white/5">
                <VideoOff className="w-8 h-8" />
              </div>
              <p className="text-[11px] text-slate-500 mt-2 font-mono">Camera shutter closed</p>
            </div>
          )}

          {/* User badge */}
          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
            <div className="bg-slate-950/80 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-xl border border-white/10 max-w-[70%] truncate font-medium">
              {currentUser.name} (You)
            </div>
            {micOn && (
              <div className="flex items-center gap-1 bg-slate-950/80 border border-white/10 p-1.5 rounded-xl backdrop-blur-md">
                <div 
                  className="bg-emerald-500 h-2 rounded transition-all duration-300" 
                  style={{ width: `${audioMeter / 3}px` }} 
                />
              </div>
            )}
          </div>
        </div>

        {/* Remote Streams list */}
        {session.participants
          .filter((p) => p.userId !== currentUser.id)
          .map((participant) => (
            <div key={participant.userId} className="relative aspect-video rounded-xl bg-slate-900 border border-white/10 overflow-hidden shadow-lg">
              {participant.videoEnabled ? (
                <div className="absolute inset-0 bg-gradient-to-tr from-violet-900/40 to-slate-950/20 flex items-center justify-center">
                  <div className="w-20 h-20 rounded-full border-4 border-violet-500/30 overflow-hidden relative shadow-lg">
                    <img src={resolveAvatar(participant.userId)} alt="User feed" className="w-full h-full object-cover" />
                  </div>
                  <div className="absolute top-4 right-4 bg-violet-500/20 text-violet-400 text-[10px] font-bold tracking-wider uppercase px-2 py-0.5 rounded-full border border-violet-500/30 backdrop-blur-md">
                    Target Node
                  </div>
                </div>
              ) : (
                <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900">
                  <div className="w-20 h-20 rounded-full bg-slate-800 flex items-center justify-center text-slate-400 border border-white/5">
                    <VideoOff className="w-8 h-8" />
                  </div>
                  <p className="text-[11px] text-slate-500 mt-2 font-mono">Camera shutter closed</p>
                </div>
              )}

              {/* User badge */}
              <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between">
                <div className="bg-slate-950/80 backdrop-blur-md text-white text-xs px-3 py-1.5 rounded-xl border border-white/10 max-w-[70%] truncate font-semibold">
                  {resolveName(participant.userId)}
                </div>
                {participant.audioEnabled ? (
                  <span className="flex h-2.5 w-2.5 relative">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                    <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
                  </span>
                ) : (
                  <MicOff className="w-4 h-4 text-red-400 bg-slate-950/80 rounded-full p-0.5" />
                )}
              </div>
            </div>
          ))}

        {/* If no other peer was mapped */}
        {session.participants.length <= 1 && (
          <div className="col-span-1 md:col-span-2 py-8 flex flex-col items-center justify-center text-slate-500 border border-dashed border-white/10 rounded-xl">
            <AlertCircle className="w-8 h-8 text-blue-400 mb-2 animate-bounce" />
            <p className="text-xs font-semibold text-slate-300">Awaiting your Peer team members to connect...</p>
            <p className="text-[10px] text-slate-500 mt-1">Invitation signals has been sent to their inbox</p>
          </div>
        )}
      </div>

      {/* Control console bar */}
      <div className="p-4 bg-slate-950/80 border-t border-white/5 backdrop-blur-md flex items-center justify-between">
        <span className="text-[10px] text-slate-500 font-mono tracking-wider">
          AES-256 SECURE CONNECTION MATCH
        </span>

        <div className="flex items-center gap-3">
          {/* Mute toggle button */}
          <button
            onClick={() => setMicOn(!micOn)}
            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
              micOn 
                ? 'bg-slate-800 hover:bg-slate-700 text-white border-white/10' 
                : 'bg-red-950/50 hover:bg-red-900 border-red-500/30 text-red-400'
            }`}
            title={micOn ? 'Mute microphone' : 'Unmute microphone'}
          >
            {micOn ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </button>

          {/* Camera toggle button */}
          <button
            onClick={() => setCamOn(!camOn)}
            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
              camOn 
                ? 'bg-slate-800 hover:bg-slate-700 text-white border-white/10' 
                : 'bg-red-950/50 hover:bg-red-900 border-red-500/30 text-red-400'
            }`}
            title={camOn ? 'Disable camera' : 'Enable camera'}
          >
            {camOn ? <Video className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </button>

          {/* Screen Share toggle */}
          <button
            onClick={() => setScreenSharing(!screenSharing)}
            className={`w-10 h-10 rounded-xl flex items-center justify-center border transition-all cursor-pointer ${
              screenSharing 
                ? 'bg-emerald-600 hover:bg-emerald-500 text-white border-transparent' 
                : 'bg-slate-800 hover:bg-slate-700 text-white border-white/10'
            }`}
            title={screenSharing ? 'Stop screen sharing' : 'Share your screen'}
          >
            <Monitor className="w-5 h-5" />
          </button>

          {/* Hang Up button */}
          <button
            onClick={onHangup}
            className="px-6 h-10 bg-red-600 hover:bg-red-500 text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer shadow-lg shadow-red-900/20"
          >
            <PhoneOff className="w-4 h-4" />
            End Call
          </button>
        </div>

        <div className="text-[10px] text-slate-500 font-mono">
          CODEC: OPUS // VP9
        </div>
      </div>
    </div>
  );
}
