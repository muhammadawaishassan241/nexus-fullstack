import React, { useEffect, useRef, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Mic, MicOff, Video as VideoIcon, VideoOff, PhoneOff, Copy, Users } from 'lucide-react';
import toast from 'react-hot-toast';
import { useAuth } from '../../context/AuthContext';
import { Button } from '../../components/ui/Button';
import { getSocket } from '../../services/socket';

// Public STUN server — helps two browsers discover their public network
// address so they can connect directly to each other. No account/setup needed.
const ICE_SERVERS = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export const VideoCallPage: React.FC = () => {
  const { roomId: roomIdParam } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [roomId, setRoomId] = useState(roomIdParam || '');
  const [joined, setJoined] = useState(false);
  const [micOn, setMicOn] = useState(true);
  const [cameraOn, setCameraOn] = useState(true);
  const [remoteConnected, setRemoteConnected] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const remoteVideoRef = useRef<HTMLVideoElement>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const peerConnectionRef = useRef<RTCPeerConnection | null>(null);
  const remoteSocketIdRef = useRef<string | null>(null);

  const socket = getSocket();

  const createPeerConnection = (remoteSocketId: string) => {
    const pc = new RTCPeerConnection(ICE_SERVERS);

    // Send our video/audio tracks to the other peer
    localStreamRef.current?.getTracks().forEach((track) => {
      pc.addTrack(track, localStreamRef.current!);
    });

    // When the other peer's video/audio arrives, show it
    pc.ontrack = (event) => {
      if (remoteVideoRef.current) {
        remoteVideoRef.current.srcObject = event.streams[0];
      }
      setRemoteConnected(true);
    };

    // Whenever we discover a new network path, send it to the other peer
    pc.onicecandidate = (event) => {
      if (event.candidate) {
        socket.emit('ice-candidate', { to: remoteSocketId, candidate: event.candidate });
      }
    };

    peerConnectionRef.current = pc;
    return pc;
  };

  const joinCall = async () => {
    if (!roomId.trim()) {
      toast.error('Please enter a room ID');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
      localStreamRef.current = stream;
      if (localVideoRef.current) {
        localVideoRef.current.srcObject = stream;
      }

      socket.connect();
      socket.emit('join-room', { roomId, name: user?.name || 'Guest' });
      setJoined(true);
    } catch (err) {
      toast.error('Could not access camera/microphone. Check browser permissions.');
    }
  };

  useEffect(() => {
    // Another user joined AFTER us — we initiate the connection (create the offer)
    socket.on('user-joined', async ({ socketId }) => {
      remoteSocketIdRef.current = socketId;
      const pc = createPeerConnection(socketId);
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      socket.emit('offer', { to: socketId, offer });
      toast.success('Someone joined the call');
    });

    // We joined AFTER someone else — we receive their offer and answer it
    socket.on('offer', async ({ from, offer }) => {
      remoteSocketIdRef.current = from;
      const pc = createPeerConnection(from);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('answer', { to: from, answer });
    });

    // Our offer was answered — finish setting up the connection
    socket.on('answer', async ({ answer }) => {
      await peerConnectionRef.current?.setRemoteDescription(new RTCSessionDescription(answer));
    });

    // Exchange network path info until a direct connection is found
    socket.on('ice-candidate', async ({ candidate }) => {
      try {
        await peerConnectionRef.current?.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (err) {
        console.error('Error adding ICE candidate', err);
      }
    });

    socket.on('user-left', () => {
      toast('The other person left the call');
      setRemoteConnected(false);
      if (remoteVideoRef.current) remoteVideoRef.current.srcObject = null;
      peerConnectionRef.current?.close();
    });

    return () => {
      socket.off('user-joined');
      socket.off('offer');
      socket.off('answer');
      socket.off('ice-candidate');
      socket.off('user-left');
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const toggleMic = () => {
    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setMicOn((prev) => !prev);
  };

  const toggleCamera = () => {
    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = !track.enabled;
    });
    setCameraOn((prev) => !prev);
  };

  const endCall = () => {
    localStreamRef.current?.getTracks().forEach((track) => track.stop());
    peerConnectionRef.current?.close();
    socket.emit('leave-room', { roomId });
    socket.disconnect();
    navigate('/meetings');
  };

  const copyRoomLink = () => {
    navigator.clipboard.writeText(roomId);
    toast.success('Room ID copied — share it with the other person');
  };

  if (!joined) {
    return (
      <div className="p-6 max-w-md mx-auto mt-12">
        <h1 className="text-2xl font-bold text-gray-900 mb-2">Join a Video Call</h1>
        <p className="text-gray-600 mb-6">
          Enter a Room ID to start or join a call. Share the same ID with the person you're
          meeting so you both land in the same room.
        </p>
        <input
          type="text"
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
          placeholder="e.g. meeting-with-bob"
          className="w-full border border-gray-300 rounded-md py-2 px-3 text-sm mb-4 focus:outline-none focus:ring-2 focus:ring-primary-500"
        />
        <Button fullWidth onClick={joinCall} leftIcon={<VideoIcon size={18} />}>
          Join Call
        </Button>
      </div>
    );
  }

  return (
    <div className="p-6 max-w-5xl mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-xl font-bold text-gray-900">Room: {roomId}</h1>
        <Button variant="outline" onClick={copyRoomLink} leftIcon={<Copy size={16} />}>
          Copy Room ID
        </Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
        <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video">
          <video ref={localVideoRef} autoPlay playsInline muted className="w-full h-full object-cover" />
          <span className="absolute bottom-2 left-2 text-white text-xs bg-black/50 px-2 py-1 rounded">
            You
          </span>
        </div>

        <div className="relative bg-gray-900 rounded-lg overflow-hidden aspect-video flex items-center justify-center">
          <video ref={remoteVideoRef} autoPlay playsInline className="w-full h-full object-cover" />
          {!remoteConnected && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-gray-400">
              <Users size={32} className="mb-2" />
              <span className="text-sm">Waiting for the other person to join...</span>
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-center gap-4">
        <Button
          variant={micOn ? 'outline' : 'primary'}
          onClick={toggleMic}
          leftIcon={micOn ? <Mic size={18} /> : <MicOff size={18} />}
        >
          {micOn ? 'Mute' : 'Unmute'}
        </Button>
        <Button
          variant={cameraOn ? 'outline' : 'primary'}
          onClick={toggleCamera}
          leftIcon={cameraOn ? <VideoIcon size={18} /> : <VideoOff size={18} />}
        >
          {cameraOn ? 'Stop Video' : 'Start Video'}
        </Button>
        <Button variant="ghost" onClick={endCall} leftIcon={<PhoneOff size={18} />}>
          End Call
        </Button>
      </div>
    </div>
  );
};