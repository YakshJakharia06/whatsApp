import { create } from 'zustand'
import { getSocket } from '../socket/socket'

const ICE_SERVERS = {
  iceServers: [{ urls: 'stun:stun.l.google.com:19302' }]
}

let peerConnection = null
let pendingIceCandidates = []

function cleanupPeer(localStream) {
  if (localStream) {
    localStream.getTracks().forEach((t) => t.stop())
  }
  if (peerConnection) {
    peerConnection.close()
    peerConnection = null
  }
  pendingIceCandidates = []
}

export const useCallStore = create((set, get) => ({
  status: 'idle', // idle | calling | incoming | connected
  callType: 'audio', // audio | video
  peer: null, // { id, name, avatar }
  chatId: null,
  incomingOffer: null,
  localStream: null,
  remoteStream: null,
  muted: false,
  videoOff: false,
  error: '',

  resetCall: () => {
    cleanupPeer(get().localStream)
    set({
      status: 'idle',
      callType: 'audio',
      peer: null,
      chatId: null,
      incomingOffer: null,
      localStream: null,
      remoteStream: null,
      muted: false,
      videoOff: false,
      error: ''
    })
  },

  startCall: async ({ peer, chatId, callType = 'audio' }) => {
    const socket = getSocket()
    if (!socket || !peer?.id) return
    try {
      const localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'video'
      })

      peerConnection = new RTCPeerConnection(ICE_SERVERS)
      const remoteStream = new MediaStream()

      localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream)
      })

      peerConnection.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((track) => remoteStream.addTrack(track))
        set({ remoteStream })
      }

      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('call:ice-candidate', {
            toUserId: peer.id,
            candidate: event.candidate
          })
        }
      }

      const offer = await peerConnection.createOffer()
      await peerConnection.setLocalDescription(offer)

      set({
        status: 'calling',
        callType,
        peer,
        chatId,
        localStream,
        remoteStream,
        muted: false,
        videoOff: false,
        error: ''
      })

      socket.emit('call:offer', {
        toUserId: peer.id,
        chatId,
        callType,
        offer
      })
    } catch (err) {
      cleanupPeer(get().localStream)
      set({
        status: 'calling',
        callType,
        peer,
        chatId,
        error: err?.message || 'Microphone/camera permission unavailable'
      })
    }
  },

  acceptIncomingCall: async () => {
    const { peer, callType, incomingOffer } = get()
    const socket = getSocket()
    if (!socket || !peer?.id || !incomingOffer) return

    try {
      const localStream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: callType === 'video'
      })

      peerConnection = new RTCPeerConnection(ICE_SERVERS)
      const remoteStream = new MediaStream()

      localStream.getTracks().forEach((track) => {
        peerConnection.addTrack(track, localStream)
      })

      peerConnection.ontrack = (event) => {
        event.streams[0]?.getTracks().forEach((track) => remoteStream.addTrack(track))
        set({ remoteStream })
      }

      peerConnection.onicecandidate = (event) => {
        if (event.candidate) {
          socket.emit('call:ice-candidate', {
            toUserId: peer.id,
            candidate: event.candidate
          })
        }
      }

      await peerConnection.setRemoteDescription(new RTCSessionDescription(incomingOffer))
      for (const candidate of pendingIceCandidates) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
      }
      pendingIceCandidates = []

      const answer = await peerConnection.createAnswer()
      await peerConnection.setLocalDescription(answer)

      socket.emit('call:answer', { toUserId: peer.id, answer })

      set({
        status: 'connected',
        localStream,
        remoteStream,
        incomingOffer: null,
        error: ''
      })
    } catch (err) {
      set({ error: err?.message || 'Failed to access microphone/camera' })
    }
  },

  rejectIncomingCall: () => {
    const { peer } = get()
    const socket = getSocket()
    if (peer?.id) {
      socket?.emit('call:reject', { toUserId: peer.id })
    }
    get().resetCall()
  },

  endCall: () => {
    const { peer } = get()
    const socket = getSocket()
    if (peer?.id) {
      socket?.emit('call:end', { toUserId: peer.id })
    }
    get().resetCall()
  },

  toggleMute: () => {
    const { localStream, muted } = get()
    localStream?.getAudioTracks().forEach((t) => {
      t.enabled = muted
    })
    set({ muted: !muted })
  },

  toggleVideo: () => {
    const { localStream, videoOff } = get()
    localStream?.getVideoTracks().forEach((t) => {
      t.enabled = videoOff
    })
    set({ videoOff: !videoOff })
  },

  bindCallEvents: () => {
    const socket = getSocket()
    if (!socket) return () => {}

    const onIncoming = ({ fromUserId, fromName, fromAvatar, chatId, callType, offer }) => {
      if (get().status !== 'idle') {
        socket.emit('call:reject', { toUserId: fromUserId })
        return
      }
      set({
        status: 'incoming',
        callType: callType || 'audio',
        peer: { id: fromUserId, name: fromName, avatar: fromAvatar },
        chatId,
        incomingOffer: offer,
        error: ''
      })
    }

    const onAnswered = async ({ answer }) => {
      if (!peerConnection) return
      await peerConnection.setRemoteDescription(new RTCSessionDescription(answer))
      for (const candidate of pendingIceCandidates) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
      }
      pendingIceCandidates = []
      set({ status: 'connected' })
    }

    const onIceCandidate = async ({ candidate }) => {
      if (peerConnection && peerConnection.remoteDescription) {
        await peerConnection.addIceCandidate(new RTCIceCandidate(candidate))
      } else if (candidate) {
        pendingIceCandidates.push(candidate)
      }
    }

    const onRejected = () => {
      get().resetCall()
    }

    const onEnded = () => {
      get().resetCall()
    }

    socket.on('call:incoming', onIncoming)
    socket.on('call:answered', onAnswered)
    socket.on('call:ice-candidate', onIceCandidate)
    socket.on('call:rejected', onRejected)
    socket.on('call:ended', onEnded)

    return () => {
      socket.off('call:incoming', onIncoming)
      socket.off('call:answered', onAnswered)
      socket.off('call:ice-candidate', onIceCandidate)
      socket.off('call:rejected', onRejected)
      socket.off('call:ended', onEnded)
    }
  }
}))
