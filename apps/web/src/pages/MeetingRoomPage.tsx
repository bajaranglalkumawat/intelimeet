import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { WebRTCManager } from '../lib/webrtc';
import { getSocket } from '../lib/socket';
import { useAuthStore } from '../store/authStore';
import { useMeetingStore } from '../store/meetingStore';
import { api } from '../lib/axios';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Avatar } from '../components/ui/Avatar';
import {
  Mic,
  MicOff,
  Video as VideoIcon,
  VideoOff,
  Monitor,
  Hand,
  MessageSquare,
  Users,
  PhoneOff,
  Send,
  X,
  Sparkles,
  Shield,
} from 'lucide-react';

export const MeetingRoomPage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuthStore();
  const {
    micEnabled,
    cameraEnabled,
    isScreenSharing,
    handRaised,
    messages,
    participants,
    activeTab,
    setMicEnabled,
    setCameraEnabled,
    setIsScreenSharing,
    setHandRaised,
    addMessage,
    setParticipant,
    removeParticipant,
    setActiveTab,
    resetMeeting,
  } = useMeetingStore();

  const [meeting, setMeeting] = useState<any>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStreams, setRemoteStreams] = useState<Map<string, MediaStream>>(new Map());
  const [inputMessage, setInputMessage] = useState('');
  const [isSidePanelOpen, setIsSidePanelOpen] = useState(true);
  const [connectionStatus, setConnectionStatus] = useState<'Connecting' | 'Connected' | 'Disconnected'>('Connecting');

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const webrtcRef = useRef<WebRTCManager | null>(null);

  useEffect(() => {
    if (!id || !user) return;
    initRoom();

    return () => {
      webrtcRef.current?.leave();
      resetMeeting();
    };
  }, [id, user]);

  async function initRoom() {
    try {
      const res: any = await api.post(`/meetings/${id}/join`);
      setMeeting(res.data);

      const rtcConfigResponse: any = await api.get('/meetings/rtc-config');
      const manager = new WebRTCManager(id!, rtcConfigResponse.data.iceServers);
      webrtcRef.current = manager;

      const stream = await manager.getLocalMedia(cameraEnabled, micEnabled);
      setLocalStream(stream);

      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      manager.setupSignaling(
        (userId, rStream) => {
          setRemoteStreams((prev) => {
            const next = new Map(prev);
            next.set(userId, rStream);
            return next;
          });
          setParticipant(userId, { userId, name: `Participant (${userId.slice(-4)})` });
        },
        (userId) => {
          setRemoteStreams((prev) => {
            const next = new Map(prev);
            next.delete(userId);
            return next;
          });
          removeParticipant(userId);
        },
      );

      setConnectionStatus('Connected');

      // Listen for socket events
      const socket = getSocket();
      socket.on('meeting-message', (msg: any) => {
        addMessage(msg);
      });

      socket.on('toggle-mic', ({ userId, enabled }) => {
        setParticipant(userId, { micEnabled: enabled });
      });

      socket.on('toggle-camera', ({ userId, enabled }) => {
        setParticipant(userId, { cameraEnabled: enabled });
      });

      socket.on('raise-hand', ({ userId, name }) => {
        setParticipant(userId, { handRaised: true, name });
      });

      socket.on('lower-hand', ({ userId }) => {
        setParticipant(userId, { handRaised: false });
      });

      socket.on('meeting-ended', () => {
        alert('The organizer has ended the meeting for everyone.');
        navigate(`/meetings/${id}`);
      });
    } catch (err: any) {
      console.error('Failed to join meeting room:', err);
      alert(err.message || 'Could not join meeting room');
      navigate('/meetings');
    }
  }

  const handleToggleMic = () => {
    const next = !micEnabled;
    setMicEnabled(next);
    webrtcRef.current?.toggleAudio(next);
    getSocket().emit('toggle-mic', { meetingId: id, enabled: next });
  };

  const handleToggleCamera = () => {
    const next = !cameraEnabled;
    setCameraEnabled(next);
    webrtcRef.current?.toggleVideo(next);
    getSocket().emit('toggle-camera', { meetingId: id, enabled: next });
  };

  const handleToggleScreenShare = async () => {
    if (!isScreenSharing) {
      const stream = await webrtcRef.current?.startScreenShare();
      if (stream) {
        setIsScreenSharing(true);
        if (localVideoRef.current) localVideoRef.current.srcObject = stream;
        getSocket().emit('screen-share-started', { meetingId: id });
      }
    } else {
      webrtcRef.current?.stopScreenShare();
      setIsScreenSharing(false);
      if (localVideoRef.current && localStream) localVideoRef.current.srcObject = localStream;
      getSocket().emit('screen-share-stopped', { meetingId: id });
    }
  };

  const handleToggleHand = () => {
    const next = !handRaised;
    setHandRaised(next);
    if (next) getSocket().emit('raise-hand', { meetingId: id });
    else getSocket().emit('lower-hand', { meetingId: id });
  };

  const handleSendMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputMessage.trim()) return;
    getSocket().emit('meeting-message', { meetingId: id, body: inputMessage.trim() });
    setInputMessage('');
  };

  const handleEndMeeting = async () => {
    if (!confirm('End meeting for everyone?')) return;
    try {
      await api.post(`/meetings/${id}/end`);
      getSocket().emit('end-meeting', { meetingId: id });
      navigate(`/meetings/${id}`);
    } catch (err: any) {
      alert(err.message || 'Failed to end meeting');
    }
  };

  const handleLeaveMeeting = () => {
    webrtcRef.current?.leave();
    navigate(`/meetings/${id}`);
  };

  return (
    <div className="fixed inset-0 bg-slate-950 text-slate-100 flex flex-col z-50 overflow-hidden font-sans">
      {/* Top Bar */}
      <header className="h-14 bg-slate-900 border-b border-slate-800 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-bold text-slate-100 truncate max-w-xs md:max-w-md">
            {meeting?.title || 'Live Meeting'}
          </h2>
          <span className="flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-950 border border-emerald-800 text-[10px] font-semibold text-emerald-400">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping"></span>
            {connectionStatus}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {user?._id === meeting?.organizerId?._id && (
            <span className="text-xs font-semibold text-amber-400 flex items-center gap-1 bg-amber-500/10 px-2.5 py-1 rounded-lg border border-amber-500/20">
              <Shield className="w-3.5 h-3.5" /> Host Controls
            </span>
          )}
        </div>
      </header>

      {/* Main Grid + Collapsible Side Panel */}
      <div className="flex-1 flex overflow-hidden p-4 gap-4">
        {/* Video Tiles Grid */}
        <div className="flex-1 bg-slate-900/50 border border-slate-800 rounded-2xl p-4 flex flex-col justify-center items-center relative overflow-hidden">
          <div className="w-full h-full grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 items-center justify-center auto-rows-fr">
            {/* Local Video Tile */}
            <div className="relative bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden flex items-center justify-center group shadow-xl">
              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className={`w-full h-full object-cover ${!cameraEnabled ? 'hidden' : ''}`}
              />
              {!cameraEnabled && (
                <div className="flex flex-col items-center justify-center gap-2">
                  <Avatar name={user?.name || 'You'} size="lg" />
                  <span className="text-xs text-slate-400">Camera Off</span>
                </div>
              )}

              {/* Badges & Overlay */}
              <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-semibold text-slate-200 border border-slate-800">
                <span>You ({user?.name})</span>
                {!micEnabled && <MicOff className="w-3.5 h-3.5 text-rose-400" />}
              </div>

              {handRaised && (
                <div className="absolute top-3 right-3 bg-amber-500 text-slate-950 p-1.5 rounded-full shadow-lg animate-bounce">
                  <Hand className="w-4 h-4" />
                </div>
              )}
            </div>

            {/* Remote Video Tiles */}
            {Array.from(remoteStreams.entries()).map(([peerUserId, stream]) => {
              const pData = participants.get(peerUserId);
              return (
                <RemoteVideoTile
                  key={peerUserId}
                  userId={peerUserId}
                  name={pData?.name || `Participant (${peerUserId.slice(-4)})`}
                  stream={stream}
                  micEnabled={pData?.micEnabled ?? true}
                  cameraEnabled={pData?.cameraEnabled ?? true}
                  handRaised={pData?.handRaised ?? false}
                />
              );
            })}
          </div>
        </div>

        {/* Collapsible Chat & Participants Side Panel */}
        {isSidePanelOpen && (
          <aside className="w-80 bg-slate-900 border border-slate-800 rounded-2xl flex flex-col overflow-hidden shrink-0">
            {/* Panel Tabs */}
            <div className="flex items-center border-b border-slate-800">
              <button
                onClick={() => setActiveTab('chat')}
                className={`flex-1 py-3 text-xs font-bold border-b-2 flex items-center justify-center gap-2 transition-colors ${
                  activeTab === 'chat' ? 'border-brand-500 text-brand-400 bg-slate-950/40' : 'border-transparent text-slate-400'
                }`}
              >
                <MessageSquare className="w-4 h-4" /> Chat
              </button>
              <button
                onClick={() => setActiveTab('participants')}
                className={`flex-1 py-3 text-xs font-bold border-b-2 flex items-center justify-center gap-2 transition-colors ${
                  activeTab === 'participants' ? 'border-brand-500 text-brand-400 bg-slate-950/40' : 'border-transparent text-slate-400'
                }`}
              >
                <Users className="w-4 h-4" /> People ({remoteStreams.size + 1})
              </button>
              <button
                onClick={() => setIsSidePanelOpen(false)}
                className="p-3 text-slate-400 hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Panel Body */}
            <div className="flex-1 flex flex-col overflow-hidden p-4">
              {activeTab === 'chat' ? (
                <div className="flex-1 flex flex-col justify-between h-full">
                  <div className="flex-1 overflow-y-auto space-y-3 pr-1">
                    {messages.length === 0 ? (
                      <p className="text-xs text-slate-500 italic text-center py-8">No messages yet. Start the conversation!</p>
                    ) : (
                      messages.map((m, idx) => (
                        <div key={m.id || idx} className="bg-slate-950/80 p-3 rounded-xl border border-slate-800/80 space-y-1">
                          <div className="flex items-center justify-between text-[11px]">
                            <span className="font-bold text-brand-400">{m.senderName}</span>
                            <span className="text-[9px] text-slate-500">{new Date(m.createdAt).toLocaleTimeString()}</span>
                          </div>
                          <p className="text-xs text-slate-200">{m.body}</p>
                        </div>
                      ))
                    )}
                  </div>

                  <form onSubmit={handleSendMessage} className="pt-3 border-t border-slate-800 flex items-center gap-2">
                    <input
                      type="text"
                      placeholder="Type a message..."
                      value={inputMessage}
                      onChange={(e) => setInputMessage(e.target.value)}
                      className="flex-1 bg-slate-950 border border-slate-800 rounded-xl px-3 py-2 text-xs text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-brand-500"
                    />
                    <Button type="submit" size="sm" icon={<Send className="w-3.5 h-3.5" />}></Button>
                  </form>
                </div>
              ) : (
                <div className="space-y-3 overflow-y-auto">
                  <div className="p-3 bg-slate-950/60 rounded-xl border border-slate-800 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <Avatar name={user?.name || 'You'} size="sm" />
                      <span className="text-xs font-semibold text-slate-200">{user?.name} (You)</span>
                    </div>
                    <Badge variant="info">Host</Badge>
                  </div>

                  {Array.from(remoteStreams.keys()).map((peerId) => {
                    const p = participants.get(peerId);
                    return (
                      <div key={peerId} className="p-3 bg-slate-950/40 rounded-xl border border-slate-800/60 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <Avatar name={p?.name || 'Participant'} size="sm" />
                          <span className="text-xs text-slate-300">{p?.name || peerId.slice(-6)}</span>
                        </div>
                        {p?.handRaised && <Hand className="w-4 h-4 text-amber-400" />}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Meeting Controls Bar */}
      <footer className="h-20 bg-slate-900 border-t border-slate-800 px-6 flex items-center justify-between shrink-0">
        <div className="flex items-center gap-3">
          <Button
            variant={micEnabled ? 'secondary' : 'danger'}
            onClick={handleToggleMic}
            className="rounded-full w-11 h-11 p-0"
          >
            {micEnabled ? <Mic className="w-5 h-5" /> : <MicOff className="w-5 h-5" />}
          </Button>

          <Button
            variant={cameraEnabled ? 'secondary' : 'danger'}
            onClick={handleToggleCamera}
            className="rounded-full w-11 h-11 p-0"
          >
            {cameraEnabled ? <VideoIcon className="w-5 h-5" /> : <VideoOff className="w-5 h-5" />}
          </Button>

          <Button
            variant={isScreenSharing ? 'primary' : 'secondary'}
            onClick={handleToggleScreenShare}
            className="rounded-full w-11 h-11 p-0"
            title="Share Screen"
          >
            <Monitor className="w-5 h-5" />
          </Button>

          <Button
            variant={handRaised ? 'warning' : 'secondary'}
            onClick={handleToggleHand}
            className="rounded-full w-11 h-11 p-0"
            title="Raise Hand"
          >
            <Hand className="w-5 h-5" />
          </Button>
        </div>

        {/* Center Panel Toggles */}
        <div className="flex items-center gap-3">
          <Button
            variant="ghost"
            onClick={() => {
              setActiveTab('chat');
              setIsSidePanelOpen(true);
            }}
            icon={<MessageSquare className="w-4 h-4" />}
          >
            Chat
          </Button>

          <Button
            variant="ghost"
            onClick={() => {
              setActiveTab('participants');
              setIsSidePanelOpen(true);
            }}
            icon={<Users className="w-4 h-4" />}
          >
            People ({remoteStreams.size + 1})
          </Button>
        </div>

        {/* Leave / End Actions */}
        <div className="flex items-center gap-3">
          <Button variant="danger" onClick={handleLeaveMeeting} icon={<PhoneOff className="w-4 h-4" />}>
            Leave Meeting
          </Button>

          {user?._id === meeting?.organizerId?._id && (
            <Button variant="outline" onClick={handleEndMeeting} className="border-rose-800 text-rose-400 hover:bg-rose-950">
              End for All
            </Button>
          )}
        </div>
      </footer>
    </div>
  );
};

// Component for Remote Video Track Binding
const RemoteVideoTile: React.FC<{
  userId: string;
  name: string;
  stream: MediaStream;
  micEnabled: boolean;
  cameraEnabled: boolean;
  handRaised: boolean;
}> = ({ userId, name, stream, micEnabled, cameraEnabled, handRaised }) => {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  return (
    <div className="relative bg-slate-950 border border-slate-800 rounded-2xl overflow-hidden flex items-center justify-center group shadow-xl w-full h-full">
      <video ref={videoRef} autoPlay playsInline className={`w-full h-full object-cover ${!cameraEnabled ? 'hidden' : ''}`} />
      {!cameraEnabled && (
        <div className="flex flex-col items-center justify-center gap-2">
          <Avatar name={name} size="lg" />
          <span className="text-xs text-slate-400">Camera Off</span>
        </div>
      )}

      <div className="absolute bottom-3 left-3 flex items-center gap-2 bg-slate-900/80 backdrop-blur-md px-3 py-1 rounded-lg text-xs font-semibold text-slate-200 border border-slate-800">
        <span>{name}</span>
        {!micEnabled && <MicOff className="w-3.5 h-3.5 text-rose-400" />}
      </div>

      {handRaised && (
        <div className="absolute top-3 right-3 bg-amber-500 text-slate-950 p-1.5 rounded-full shadow-lg animate-bounce">
          <Hand className="w-4 h-4" />
        </div>
      )}
    </div>
  );
};
