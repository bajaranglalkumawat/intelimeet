import { create } from 'zustand';

export interface ChatMessage {
  id: string;
  senderId: string;
  senderName: string;
  body: string;
  createdAt: string;
  system?: boolean;
}

export interface Participant {
  userId: string;
  name: string;
  socketId?: string;
  micEnabled: boolean;
  cameraEnabled: boolean;
  handRaised: boolean;
  isSpeaking?: boolean;
  stream?: MediaStream;
}

interface MeetingState {
  activeMeetingId: string | null;
  micEnabled: boolean;
  cameraEnabled: boolean;
  isScreenSharing: boolean;
  handRaised: boolean;
  messages: ChatMessage[];
  participants: Map<string, Participant>;
  activeTab: 'chat' | 'participants' | 'agenda' | 'ai';

  setActiveMeetingId: (id: string | null) => void;
  setMicEnabled: (enabled: boolean) => void;
  setCameraEnabled: (enabled: boolean) => void;
  setIsScreenSharing: (sharing: boolean) => void;
  setHandRaised: (raised: boolean) => void;
  addMessage: (msg: ChatMessage) => void;
  setMessages: (messages: ChatMessage[]) => void;
  setParticipant: (userId: string, participant: Partial<Participant>) => void;
  removeParticipant: (userId: string) => void;
  setActiveTab: (tab: 'chat' | 'participants' | 'agenda' | 'ai') => void;
  resetMeeting: () => void;
}

export const useMeetingStore = create<MeetingState>((set, get) => ({
  activeMeetingId: null,
  micEnabled: true,
  cameraEnabled: true,
  isScreenSharing: false,
  handRaised: false,
  messages: [],
  participants: new Map(),
  activeTab: 'chat',

  setActiveMeetingId: (activeMeetingId) => set({ activeMeetingId }),
  setMicEnabled: (micEnabled) => set({ micEnabled }),
  setCameraEnabled: (cameraEnabled) => set({ cameraEnabled }),
  setIsScreenSharing: (isScreenSharing) => set({ isScreenSharing }),
  setHandRaised: (handRaised) => set({ handRaised }),

  addMessage: (msg) => set({ messages: [...get().messages, msg] }),
  setMessages: (messages) => set({ messages }),

  setParticipant: (userId, data) => {
    const map = new Map(get().participants);
    const existing = map.get(userId) || {
      userId,
      name: data.name || 'Participant',
      micEnabled: true,
      cameraEnabled: true,
      handRaised: false,
    };
    map.set(userId, { ...existing, ...data });
    set({ participants: map });
  },

  removeParticipant: (userId) => {
    const map = new Map(get().participants);
    map.delete(userId);
    set({ participants: map });
  },

  setActiveTab: (activeTab) => set({ activeTab }),

  resetMeeting: () =>
    set({
      activeMeetingId: null,
      micEnabled: true,
      cameraEnabled: true,
      isScreenSharing: false,
      handRaised: false,
      messages: [],
      participants: new Map(),
      activeTab: 'chat',
    }),
}));
