import { getSocket } from './socket';

export interface WebRTCConfig {
  iceServers: RTCIceServer[];
}

export const DEFAULT_ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
];

export class WebRTCManager {
  private peers: Map<string, RTCPeerConnection> = new Map();
  private localStream: MediaStream | null = null;
  private screenStream: MediaStream | null = null;
  private meetingId: string;
  private iceServers: RTCIceServer[];
  private onRemoteStreamCallback: ((userId: string, stream: MediaStream) => void) | null = null;
  private onPeerDisconnectCallback: ((userId: string) => void) | null = null;

  constructor(meetingId: string, iceServers: RTCIceServer[] = DEFAULT_ICE_SERVERS) {
    this.meetingId = meetingId;
    this.iceServers = iceServers;
  }

  public async getLocalMedia(video = true, audio = true): Promise<MediaStream> {
    try {
      this.localStream = await navigator.mediaDevices.getUserMedia({ video, audio });
      return this.localStream;
    } catch (error) {
      if (video && audio) {
        try {
          this.localStream = await navigator.mediaDevices.getUserMedia({ video: false, audio: true });
          console.warn('Camera unavailable; joined using microphone only');
          return this.localStream;
        } catch {
          // Preserve the original error, which may give a more useful permission/device diagnosis.
        }
      }
      throw error;
    }
  }

  public async startScreenShare(): Promise<MediaStream | null> {
    try {
      this.screenStream = await navigator.mediaDevices.getDisplayMedia({ video: true });
      const videoTrack = this.screenStream.getVideoTracks()[0];

      // Replace track on existing peer connections
      for (const pc of this.peers.values()) {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (sender && videoTrack) {
          sender.replaceTrack(videoTrack);
        }
      }

      videoTrack.onended = () => {
        this.stopScreenShare();
      };

      return this.screenStream;
    } catch (err) {
      console.error('Screen sharing failed or cancelled:', err);
      return null;
    }
  }

  public stopScreenShare() {
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((track) => track.stop());
      this.screenStream = null;
    }
    // Revert to camera video track
    const cameraTrack = this.localStream?.getVideoTracks()[0];
    if (cameraTrack) {
      for (const pc of this.peers.values()) {
        const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
        if (sender) {
          sender.replaceTrack(cameraTrack);
        }
      }
    }
  }

  public toggleAudio(enabled: boolean) {
    if (this.localStream) {
      this.localStream.getAudioTracks().forEach((t) => (t.enabled = enabled));
    }
  }

  public toggleVideo(enabled: boolean) {
    if (this.localStream) {
      this.localStream.getVideoTracks().forEach((t) => (t.enabled = enabled));
    }
  }

  public setupSignaling(
    onRemoteStream: (userId: string, stream: MediaStream) => void,
    onPeerDisconnect: (userId: string) => void,
  ) {
    this.onRemoteStreamCallback = onRemoteStream;
    this.onPeerDisconnectCallback = onPeerDisconnect;
    const socket = getSocket();

    socket.emit('join-room', { meetingId: this.meetingId });

    socket.on('user-joined', async ({ userId, socketId }) => {
      console.log('User joined room, creating WebRTC offer:', userId);
      await this.createPeerConnection(userId, socketId, true);
    });

    socket.on('offer', async ({ fromSocketId, fromUserId, offer }) => {
      console.log('Received WebRTC offer from:', fromUserId);
      const pc = await this.createPeerConnection(fromUserId, fromSocketId, false);
      await pc.setRemoteDescription(new RTCSessionDescription(offer));
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socket.emit('answer', { targetSocketId: fromSocketId, answer, meetingId: this.meetingId });
    });

    socket.on('answer', async ({ fromUserId, answer }) => {
      console.log('Received WebRTC answer from:', fromUserId);
      const pc = this.peers.get(fromUserId);
      if (pc && pc.signalingState !== 'stable') {
        await pc.setRemoteDescription(new RTCSessionDescription(answer));
      }
    });

    socket.on('ice-candidate', async ({ fromUserId, candidate }) => {
      const pc = this.peers.get(fromUserId);
      if (pc && candidate) {
        try {
          await pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch (err) {
          console.warn('ICE candidate error:', err);
        }
      }
    });

    socket.on('user-left', ({ userId }) => {
      this.closePeer(userId);
    });
  }

  private async createPeerConnection(
    targetUserId: string,
    targetSocketId: string,
    isInitiator: boolean,
  ): Promise<RTCPeerConnection> {
    if (this.peers.has(targetUserId)) {
      this.peers.get(targetUserId)?.close();
    }

    const pc = new RTCPeerConnection({ iceServers: this.iceServers });
    this.peers.set(targetUserId, pc);

    // Add local tracks to peer
    if (this.localStream) {
      this.localStream.getTracks().forEach((track) => {
        pc.addTrack(track, this.localStream!);
      });
    }

    pc.onicecandidate = (event) => {
      if (event.candidate) {
        getSocket().emit('ice-candidate', {
          targetSocketId,
          candidate: event.candidate,
          meetingId: this.meetingId,
        });
      }
    };

    pc.ontrack = (event) => {
      if (event.streams && event.streams[0] && this.onRemoteStreamCallback) {
        this.onRemoteStreamCallback(targetUserId, event.streams[0]);
      }
    };

    pc.onconnectionstatechange = () => {
      console.log(`Peer ${targetUserId} connection state: ${pc.connectionState}`);
      if (['disconnected', 'failed', 'closed'].includes(pc.connectionState)) {
        this.closePeer(targetUserId);
      }
    };

    if (isInitiator) {
      const offer = await pc.createOffer();
      await pc.setLocalDescription(offer);
      getSocket().emit('offer', { targetSocketId, offer, meetingId: this.meetingId });
    }

    return pc;
  }

  private closePeer(userId: string) {
    const pc = this.peers.get(userId);
    if (pc) {
      pc.close();
      this.peers.delete(userId);
    }
    if (this.onPeerDisconnectCallback) {
      this.onPeerDisconnectCallback(userId);
    }
  }

  public leave() {
    const socket = getSocket();
    socket.emit('leave-room', { meetingId: this.meetingId });
    this.peers.forEach((pc) => pc.close());
    this.peers.clear();
    if (this.localStream) {
      this.localStream.getTracks().forEach((t) => t.stop());
      this.localStream = null;
    }
    if (this.screenStream) {
      this.screenStream.getTracks().forEach((t) => t.stop());
      this.screenStream = null;
    }
  }
}
