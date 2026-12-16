import { useEffect, useRef, useState } from 'react'
import { Mic, MicOff, Phone, PhoneOff, Video, VideoOff } from 'lucide-react'
import Avatar from '../common/Avatar'
import { useCallStore } from '../../store/callStore'

function formatTimer(sec) {
  const m = String(Math.floor(sec / 60)).padStart(2, '0')
  const s = String(sec % 60).padStart(2, '0')
  return `${m}:${s}`
}

export default function CallModal() {
  const {
    status,
    callType,
    peer,
    localStream,
    remoteStream,
    muted,
    videoOff,
    error,
    acceptIncomingCall,
    rejectIncomingCall,
    endCall,
    toggleMute,
    toggleVideo
  } = useCallStore()

  const localVideoRef = useRef(null)
  const remoteMediaRef = useRef(null)
  const [seconds, setSeconds] = useState(0)

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream
    }
  }, [localStream])

  useEffect(() => {
    if (remoteMediaRef.current && remoteStream) {
      remoteMediaRef.current.srcObject = remoteStream
    }
  }, [remoteStream])

  useEffect(() => {
    if (status !== 'connected') {
      setSeconds(0)
      return
    }
    const id = setInterval(() => setSeconds((s) => s + 1), 1000)
    return () => clearInterval(id)
  }, [status])

  if (status === 'idle') return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
      <div className="relative flex w-full max-w-md flex-col items-center overflow-hidden rounded-2xl bg-[#111b21] p-6 text-white shadow-2xl">
        {callType === 'video' && status === 'connected' ? (
          <div className="relative mb-5 h-72 w-full overflow-hidden rounded-xl bg-black">
            <video
              ref={remoteMediaRef}
              autoPlay
              playsInline
              className="h-full w-full object-cover"
            />
            <video
              ref={localVideoRef}
              autoPlay
              muted
              playsInline
              className="absolute bottom-3 right-3 h-24 w-20 rounded-lg border border-white/20 bg-black object-cover"
            />
          </div>
        ) : (
          <>
            <audio ref={remoteMediaRef} autoPlay />
            <div className="mb-4 mt-2">
              <Avatar src={peer?.avatar} name={peer?.name} size="xl" />
            </div>
          </>
        )}

        <h3 className="text-xl font-semibold">{peer?.name || 'Contact'}</h3>
        <p className="mt-1 text-sm text-[#aebac1]">
          {error
            ? error
            : status === 'calling'
              ? `Calling (${callType})...`
              : status === 'incoming'
                ? `Incoming ${callType} call`
                : formatTimer(seconds)}
        </p>

        <div className="mt-7 flex items-center gap-4">
          {status === 'incoming' ? (
            <>
              <button
                type="button"
                onClick={rejectIncomingCall}
                className="grid h-13 w-13 place-items-center rounded-full bg-red-600 text-white hover:bg-red-700"
                title="Decline"
              >
                <PhoneOff size={22} />
              </button>
              <button
                type="button"
                onClick={acceptIncomingCall}
                className="grid h-13 w-13 place-items-center rounded-full bg-[#00a884] text-white hover:bg-[#008f72]"
                title="Accept"
              >
                {callType === 'video' ? <Video size={22} /> : <Phone size={22} />}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={toggleMute}
                className={`grid h-12 w-12 place-items-center rounded-full ${
                  muted ? 'bg-white text-[#111b21]' : 'bg-white/15 text-white hover:bg-white/25'
                }`}
                title={muted ? 'Unmute' : 'Mute'}
              >
                {muted ? <MicOff size={20} /> : <Mic size={20} />}
              </button>

              {callType === 'video' && (
                <button
                  type="button"
                  onClick={toggleVideo}
                  className={`grid h-12 w-12 place-items-center rounded-full ${
                    videoOff ? 'bg-white text-[#111b21]' : 'bg-white/15 text-white hover:bg-white/25'
                  }`}
                  title={videoOff ? 'Turn camera on' : 'Turn camera off'}
                >
                  {videoOff ? <VideoOff size={20} /> : <Video size={20} />}
                </button>
              )}

              <button
                type="button"
                onClick={endCall}
                className="grid h-12 w-12 place-items-center rounded-full bg-red-600 text-white hover:bg-red-700"
                title="End call"
              >
                <PhoneOff size={20} />
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
