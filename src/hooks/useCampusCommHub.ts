import { useCallback, useEffect, useRef, useState } from 'react';
import type { User } from 'firebase/auth';

export interface OnlineStaffMember {
  uid: string;
  displayName: string;
  staffRole: string;
}

export interface IncomingAudioCallState {
  callerId: string;
  callerName: string;
  callerRole: string;
  sdpOffer: RTCSessionDescriptionInit;
}

export interface ActiveAudioCallState {
  peerUserId: string;
  peerName: string;
  status: 'calling' | 'connected';
  muted: boolean;
}

export interface LivePaymentAlarmEvent {
  message: string;
  remainingBalance: number;
  currency: string;
  sentAtIso: string;
}

export interface LiveCommPacket {
  commId: string;
  senderId: string;
  senderName: string;
  senderRole: string;
  recipientTarget: string;
  messageType: string;
  referenceNumber: string;
  subject: string;
  bodyContent: string;
  sentAtIso: string;
}

const RTC_CONFIG: RTCConfiguration = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }],
};

export function useCampusCommHub(user: User | null) {
  const [wsConnected, setWsConnected] = useState(false);
  const [onlineStaff, setOnlineStaff] = useState<OnlineStaffMember[]>([]);
  const [incomingCall, setIncomingCall] = useState<IncomingAudioCallState | null>(null);
  const [activeCall, setActiveCall] = useState<ActiveAudioCallState | null>(null);
  const [callStatusNotice, setCallStatusNotice] = useState('');
  const [paymentAlarmPopup, setPaymentAlarmPopup] = useState<LivePaymentAlarmEvent | null>(null);
  const [lastLiveComm, setLastLiveComm] = useState<LiveCommPacket | null>(null);

  const wsRef = useRef<WebSocket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const remoteAudioRef = useRef<HTMLAudioElement | null>(null);
  const activePeerRef = useRef<string | null>(null);
  const pendingIceRef = useRef<RTCIceCandidateInit[]>([]);

  const cleanupCallResources = useCallback(() => {
    if (pcRef.current) {
      pcRef.current.onicecandidate = null;
      pcRef.current.ontrack = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    if (localStreamRef.current) {
      for (const track of localStreamRef.current.getTracks()) {
        track.stop();
      }
      localStreamRef.current = null;
    }
    if (remoteAudioRef.current) {
      remoteAudioRef.current.srcObject = null;
    }
    activePeerRef.current = null;
    pendingIceRef.current = [];
    setActiveCall(null);
  }, []);

  const showCallNotice = useCallback((msg: string) => {
    setCallStatusNotice(msg);
    setTimeout(() => setCallStatusNotice(''), 4000);
  }, []);

  const sendWs = useCallback((payload: Record<string, unknown>) => {
    const ws = wsRef.current;
    if (ws && ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(payload));
    }
  }, []);

  const createPeerConnection = useCallback(
    async (targetUserId: string) => {
      const pc = new RTCPeerConnection(RTC_CONFIG);
      pcRef.current = pc;
      activePeerRef.current = targetUserId;

      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      localStreamRef.current = stream;
      for (const track of stream.getTracks()) {
        pc.addTrack(track, stream);
      }

      pc.onicecandidate = (event) => {
        if (event.candidate) {
          sendWs({
            type: 'SendIceCandidate',
            targetUserId,
            candidate: event.candidate.toJSON(),
          });
        }
      };

      pc.ontrack = (event) => {
        if (remoteAudioRef.current && event.streams[0]) {
          remoteAudioRef.current.srcObject = event.streams[0];
          void remoteAudioRef.current.play().catch(() => undefined);
        }
      };

      return pc;
    },
    [sendWs]
  );

  useEffect(() => {
    if (!user) {
      cleanupCallResources();
      setOnlineStaff([]);
      setWsConnected(false);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      return;
    }

    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

    const connect = async () => {
      try {
        const token = await user.getIdToken();
        if (cancelled) return;
        const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const ws = new WebSocket(`${proto}//${window.location.host}/campusCommHub`);
        wsRef.current = ws;

        ws.onopen = () => {
          ws.send(JSON.stringify({ type: 'auth', token }));
        };

        ws.onmessage = async (evt) => {
          try {
            const msg = JSON.parse(String(evt.data)) as Record<string, unknown>;
            const type = String(msg.type || '');

            if (type === 'AuthOk') {
              setWsConnected(true);
              return;
            }

            if (type === 'PresenceList' && Array.isArray(msg.onlineStaff)) {
              setOnlineStaff(msg.onlineStaff as OnlineStaffMember[]);
              return;
            }

            if (type === 'ReceiveCommunication') {
              setLastLiveComm({
                commId: String(msg.commId || ''),
                senderId: String(msg.senderId || ''),
                senderName: String(msg.senderName || ''),
                senderRole: String(msg.senderRole || ''),
                recipientTarget: String(msg.recipientTarget || ''),
                messageType: String(msg.messageType || 'CHAT'),
                referenceNumber: String(msg.referenceNumber || ''),
                subject: String(msg.subject || ''),
                bodyContent: String(msg.bodyContent || ''),
                sentAtIso: String(msg.sentAtIso || new Date().toISOString()),
              });
              return;
            }

            if (type === 'ReceivePaymentAlarm') {
              setPaymentAlarmPopup({
                message: String(msg.message || ''),
                remainingBalance: Number(msg.remainingBalance || 0),
                currency: String(msg.currency || 'ETB'),
                sentAtIso: String(msg.sentAtIso || new Date().toISOString()),
              });
              return;
            }

            if (type === 'IncomingAudioCall') {
              setIncomingCall({
                callerId: String(msg.callerId || ''),
                callerName: String(msg.callerName || 'Staff Colleague'),
                callerRole: String(msg.callerRole || 'staff'),
                sdpOffer: msg.sdpOffer as RTCSessionDescriptionInit,
              });
              return;
            }

            if (type === 'AudioCallAnswered' && pcRef.current) {
              await pcRef.current.setRemoteDescription(
                new RTCSessionDescription(msg.sdpAnswer as RTCSessionDescriptionInit)
              );
              for (const ice of pendingIceRef.current) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(ice));
              }
              pendingIceRef.current = [];
              setActiveCall((prev) => (prev ? { ...prev, status: 'connected' } : prev));
              return;
            }

            if (type === 'AudioCallRejected') {
              cleanupCallResources();
              showCallNotice(`${String(msg.responderName || 'Colleague')} declined the audio call.`);
              return;
            }

            if (type === 'ReceiveIceCandidate' && msg.candidate) {
              const cand = msg.candidate as RTCIceCandidateInit;
              if (pcRef.current && pcRef.current.remoteDescription) {
                await pcRef.current.addIceCandidate(new RTCIceCandidate(cand));
              } else {
                pendingIceRef.current.push(cand);
              }
              return;
            }

            if (type === 'AudioCallEnded') {
              setIncomingCall(null);
              cleanupCallResources();
              showCallNotice('Audio call ended.');
            }
          } catch {
            // ignore malformed hub events
          }
        };

        ws.onclose = () => {
          setWsConnected(false);
          if (!cancelled) {
            reconnectTimer = setTimeout(() => {
              void connect();
            }, 5000);
          }
        };
      } catch {
        setWsConnected(false);
      }
    };

    void connect();

    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
    };
  }, [user, cleanupCallResources, showCallNotice]);

  const startAudioCall = useCallback(
    async (targetUserId: string, targetName: string) => {
      if (!user || !wsConnected) {
        showCallNotice('Connect to Campus Hub first before placing an audio call.');
        return;
      }
      if (!navigator.mediaDevices?.getUserMedia) {
        showCallNotice('Microphone access is unavailable in this browser context.');
        return;
      }
      try {
        cleanupCallResources();
        const pc = await createPeerConnection(targetUserId);
        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        setActiveCall({
          peerUserId: targetUserId,
          peerName: targetName,
          status: 'calling',
          muted: false,
        });
        sendWs({
          type: 'StartAudioCall',
          targetUserId,
          sdpOffer: offer,
        });
      } catch {
        cleanupCallResources();
        showCallNotice('Microphone permission was denied or unavailable.');
      }
    },
    [user, wsConnected, cleanupCallResources, createPeerConnection, sendWs, showCallNotice]
  );

  const acceptIncomingCall = useCallback(async () => {
    if (!incomingCall) return;
    if (!navigator.mediaDevices?.getUserMedia) {
      showCallNotice('Microphone access is unavailable in this browser.');
      return;
    }
    const call = incomingCall;
    setIncomingCall(null);
    try {
      cleanupCallResources();
      const pc = await createPeerConnection(call.callerId);
      await pc.setRemoteDescription(new RTCSessionDescription(call.sdpOffer));
      for (const ice of pendingIceRef.current) {
        await pc.addIceCandidate(new RTCIceCandidate(ice));
      }
      pendingIceRef.current = [];
      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      setActiveCall({
        peerUserId: call.callerId,
        peerName: call.callerName,
        status: 'connected',
        muted: false,
      });
      sendWs({
        type: 'AnswerAudioCall',
        callerId: call.callerId,
        sdpAnswer: answer,
      });
    } catch {
      cleanupCallResources();
      showCallNotice('Unable to answer call — check microphone permissions.');
    }
  }, [incomingCall, cleanupCallResources, createPeerConnection, sendWs, showCallNotice]);

  const rejectIncomingCall = useCallback(() => {
    if (!incomingCall) return;
    sendWs({ type: 'RejectAudioCall', callerId: incomingCall.callerId });
    setIncomingCall(null);
  }, [incomingCall, sendWs]);

  const endAudioCall = useCallback(() => {
    const target = activePeerRef.current;
    if (target) {
      sendWs({ type: 'EndAudioCall', targetUserId: target });
    }
    cleanupCallResources();
  }, [sendWs, cleanupCallResources]);

  const toggleMute = useCallback(() => {
    if (!localStreamRef.current) return;
    const nextMuted = !(activeCall?.muted ?? false);
    for (const track of localStreamRef.current.getAudioTracks()) {
      track.enabled = !nextMuted;
    }
    setActiveCall((prev) => (prev ? { ...prev, muted: nextMuted } : prev));
  }, [activeCall]);

  const broadcastCommunication = useCallback(
    (payload: {
      commId: string;
      recipientTarget: string;
      messageType: string;
      referenceNumber?: string;
      subject: string;
      bodyContent: string;
    }) => {
      sendWs({
        type: 'BroadcastCommunication',
        ...payload,
      });
    },
    [sendWs]
  );

  return {
    wsConnected,
    onlineStaff,
    incomingCall,
    activeCall,
    callStatusNotice,
    paymentAlarmPopup,
    lastLiveComm,
    remoteAudioRef,
    startAudioCall,
    acceptIncomingCall,
    rejectIncomingCall,
    endAudioCall,
    toggleMute,
    broadcastCommunication,
    dismissPaymentAlarm: () => setPaymentAlarmPopup(null),
  };
}
