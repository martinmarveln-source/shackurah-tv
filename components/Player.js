'use client';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import Logo from './Logo';

const QUALITIES = [
  { label: 'Auto', height: -1 },
  { label: '1080p', height: 1080 },
  { label: '720p', height: 720 },
  { label: '360p', height: 360 },
];

const Player = forwardRef(function Player({ src, poster, name, onOffline, onPlaying, onRecordError }, ref) {
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const hlsRef = useRef(null);
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);
  const offlineCb = useRef(onOffline);
  const playingCb = useRef(onPlaying);
  offlineCb.current = onOffline;
  playingCb.current = onPlaying;

  const [state, setState] = useState('loading');
  const [audioOnly, setAudioOnly] = useState(false);
  const [quality, setQuality] = useState('Auto');
  const [hasLevels, setHasLevels] = useState(false);
  const [recording, setRecording] = useState(false);
  const [recSec, setRecSec] = useState(0);

  const toggleFullscreen = async () => {
    const wrap = wrapRef.current;
    const vid = videoRef.current;
    try {
      if (document.fullscreenElement) {
        await document.exitFullscreen();
      } else if (wrap?.requestFullscreen) {
        await wrap.requestFullscreen();
      } else if (vid?.webkitEnterFullscreen) {
        vid.webkitEnterFullscreen();
      }
    } catch {}
  };

  const stopRecording = () => {
    try {
      if (recorderRef.current && recorderRef.current.state !== 'inactive') {
        recorderRef.current.stop();
      }
    } catch {}
    setRecording(false);
  };

  const toggleRecording = () => {
    if (recording) {
      stopRecording();
      return;
    }
    const vid = videoRef.current;
    if (!vid || typeof MediaRecorder === 'undefined') {
      onRecordError?.('Recording is not supported in this browser.');
      return;
    }
    const capture = vid.captureStream || vid.mozCaptureStream;
    if (!capture) {
      onRecordError?.('Stream capture is not supported in this browser.');
      return;
    }
    try {
      const stream = capture.call(vid);
      const mimeType = MediaRecorder.isTypeSupported('video/webm;codecs=vp8,opus')
        ? 'video/webm;codecs=vp8,opus'
        : 'video/webm';
      const rec = new MediaRecorder(stream, { mimeType });
      chunksRef.current = [];
      rec.ondataavailable = (e) => {
        if (e.data && e.data.size > 0) chunksRef.current.push(e.data);
      };
      rec.onstop = () => {
        if (!chunksRef.current.length) return;
        const blob = new Blob(chunksRef.current, { type: 'video/webm' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${(name || 'shackurah-tv').replace(/[^a-z0-9-_]+/gi, '_')}.webm`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(url), 5000);
      };
      rec.start(1000);
      recorderRef.current = rec;
      setRecSec(0);
      setRecording(true);
    } catch {
      onRecordError?.('This stream blocks browser recording (CORS).');
    }
  };

  useEffect(() => {
    if (!recording) return;
    const iv = setInterval(() => setRecSec((s) => s + 1), 1000);
    return () => clearInterval(iv);
  }, [recording]);

  useImperativeHandle(ref, () => ({ toggleFullscreen, toggleRecording, recording }));

  useEffect(() => {
    let hls;
    let timer;
    let done = false;
    let dead = false;
    let tries = 0;
    const el = videoRef.current;

    const ok = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      setState('playing');
      setAudioOnly(el ? el.videoWidth === 0 : false);
      playingCb.current?.();
    };

    const onVideoMeta = () => {
      if (el) setAudioOnly(el.videoWidth === 0);
    };
    el?.addEventListener('loadedmetadata', onVideoMeta);
    el?.addEventListener('resize', onVideoMeta);

    const fail = () => {
      if (done || dead) return;
      done = true;
      clearTimeout(timer);
      hls?.destroy();
      setState('offline');
      offlineCb.current?.();
    };

    timer = setTimeout(fail, 5000); // 5-second stream test

    import('hls.js').then(({ default: Hls }) => {
      if (dead) return;
      if (Hls.isSupported()) {
        hls = new Hls({
          lowLatencyMode: true,
          enableWorker: true,
          startLevel: -1,
          capLevelToPlayerSize: true,
          maxBufferLength: 20,
          backBufferLength: 30,
          manifestLoadingMaxRetry: 1,
          levelLoadingMaxRetry: 1,
          fragLoadingMaxRetry: 2,
        });
        hlsRef.current = hls;
        hls.loadSource(src);
        hls.attachMedia(el);
        hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
          const levels = data?.levels || [];
          const videoLevels = levels
            .map((l, idx) => ({ l, idx }))
            .filter(({ l }) => (l.width || 0) > 0 || (l.height || 0) > 0 || Boolean(l.videoCodec));
          setHasLevels(videoLevels.length > 1);
          // Avoid starting on an audio-only variant when video variants are available
          if (videoLevels.length > 0 && levels[hls.currentLevel] && !levels[hls.currentLevel].width) {
            const preferred = videoLevels.find(({ l }) => (l.height || 0) >= 480) || videoLevels[0];
            hls.currentLevel = preferred.idx;
          }
          el.play().catch(() => {});
        });
        hls.on(Hls.Events.FRAG_BUFFERED, ok);
        hls.on(Hls.Events.ERROR, (_, d) => {
          if (!d.fatal) return;
          if (d.type === Hls.ErrorTypes.MEDIA_ERROR && tries++ < 2) return hls.recoverMediaError();
          if (d.type === Hls.ErrorTypes.NETWORK_ERROR && tries++ < 1) return hls.startLoad();
          if (done) setState('offline');
          else fail();
        });
      } else {
        el.src = src; // Safari native HLS
        el.addEventListener('playing', ok);
        el.addEventListener('error', fail);
        el.play().catch(() => {});
      }
    });

    return () => {
      dead = true;
      done = true;
      clearTimeout(timer);
      el?.removeEventListener('loadedmetadata', onVideoMeta);
      el?.removeEventListener('resize', onVideoMeta);
      try {
        if (recorderRef.current && recorderRef.current.state !== 'inactive') {
          recorderRef.current.stop();
        }
      } catch {}
      hlsRef.current = null;
      hls?.destroy();
    };
  }, [src]);

  const selectQuality = (q) => {
    setQuality(q.label);
    const hls = hlsRef.current;
    if (!hls) return;
    if (q.height === -1) {
      hls.currentLevel = -1;
      return;
    }
    const levels = hls.levels || [];
    if (levels.length === 0) return;
    let bestIdx = 0;
    let bestDiff = Infinity;
    levels.forEach((lvl, idx) => {
      const diff = Math.abs((lvl.height || 0) - q.height);
      if (diff < bestDiff) {
        bestDiff = diff;
        bestIdx = idx;
      }
    });
    hls.currentLevel = bestIdx;
  };

  const mins = String(Math.floor(recSec / 60)).padStart(2, '0');
  const secs = String(recSec % 60).padStart(2, '0');

  return (
    <div
      ref={wrapRef}
      className="relative aspect-video max-h-[72vh] w-full overflow-hidden bg-black md:rounded-2xl [&:fullscreen]:max-h-none [&:fullscreen]:rounded-none"
    >
      <video ref={videoRef} controls playsInline autoPlay className="h-full w-full" />

      {recording && (
        <div className="absolute left-3 top-3 z-20 flex items-center gap-2 rounded-full bg-accent px-3 py-1 text-xs font-bold text-white shadow-lg">
          <span className="h-2 w-2 animate-pulse rounded-full bg-white" />
          REC {mins}:{secs}
        </div>
      )}

      {/* Quality, Record & Fullscreen Overlay Controls */}
      <div className="absolute right-3 top-3 z-20 flex items-center gap-1.5 rounded-full bg-black/70 px-2 py-1 backdrop-blur">
        <button
          type="button"
          onClick={toggleRecording}
          disabled={state !== 'playing'}
          title="Record live clip to your device"
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold transition disabled:opacity-40 ${
            recording ? 'bg-accent text-white' : 'bg-white/10 text-white hover:bg-accent'
          }`}
        >
          {recording ? '⏹ Save' : '⏺ Rec'}
        </button>
        {QUALITIES.map((q) => (
          <button
            key={q.label}
            type="button"
            disabled={q.height !== -1 && !hasLevels && state === 'playing'}
            onClick={() => selectQuality(q)}
            className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition ${
              quality === q.label
                ? 'bg-accent text-white'
                : 'text-white/75 hover:text-white disabled:opacity-40'
            }`}
          >
            {q.label}
          </button>
        ))}
        <button
          type="button"
          onClick={toggleFullscreen}
          aria-label="Toggle fullscreen"
          className="ml-1 rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold text-white hover:bg-accent"
        >
          ⛶
        </button>
      </div>

      {state === 'playing' && audioOnly && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/75">
          <div className="flex flex-col items-center gap-2 px-4 text-center">
            <div className="h-16 w-28 overflow-hidden rounded-lg bg-panel/80">
              <Logo src={poster} name={name} />
            </div>
            <p className="text-xs font-semibold text-white/80">
              Audio-only stream (or unsupported video codec in this browser)
            </p>
          </div>
        </div>
      )}

      {state !== 'playing' && (
        <div className="pointer-events-none absolute inset-0 z-10 grid place-items-center bg-black/85">
          <div className="flex flex-col items-center gap-3 px-4 text-center">
            <div className="h-16 w-28 overflow-hidden rounded-lg bg-panel/80">
              <Logo src={poster} name={name} />
            </div>
            {state === 'loading' ? (
              <>
                <div className="h-8 w-8 animate-spin rounded-full border-2 border-white/20 border-t-accent" />
                <p className="text-xs text-white/60">Connecting to {name}...</p>
              </>
            ) : (
              <p className="text-sm font-medium text-white/90">This channel is offline, playing next...</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default Player;
