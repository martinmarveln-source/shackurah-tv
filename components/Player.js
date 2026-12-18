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
  const [volume, setVolume] = useState(1);
  const [muted, setMuted] = useState(false);
  const [brightness, setBrightness] = useState(1);
  const [pipActive, setPipActive] = useState(false);

  const togglePiP = async () => {
    const vid = videoRef.current;
    if (!vid) return;
    try {
      if (document.pictureInPictureElement) {
        await document.exitPictureInPicture();
        setPipActive(false);
      } else if (document.pictureInPictureEnabled && vid.requestPictureInPicture) {
        await vid.requestPictureInPicture();
        setPipActive(true);
      } else if (vid.webkitSetPresentationMode) {
        const next = vid.webkitPresentationMode === 'picture-in-picture' ? 'inline' : 'picture-in-picture';
        vid.webkitSetPresentationMode(next);
        setPipActive(next === 'picture-in-picture');
      } else {
        onRecordError?.('Picture-in-Picture is not supported in this browser.');
      }
    } catch {
      onRecordError?.('Could not start Picture-in-Picture.');
    }
  };

  const pauseStream = () => {
    try {
      videoRef.current?.pause();
    } catch {}
  };

  const changeVolume = (next) => {
    const clamped = Math.max(0, Math.min(1, Number(next)));
    setVolume(clamped);
    setMuted(clamped === 0);
    if (videoRef.current) {
      videoRef.current.volume = clamped;
      videoRef.current.muted = clamped === 0;
    }
  };

  const toggleMute = () => {
    const nextMuted = !muted;
    setMuted(nextMuted);
    if (videoRef.current) {
      videoRef.current.muted = nextMuted;
      if (!nextMuted && volume === 0) {
        setVolume(0.5);
        videoRef.current.volume = 0.5;
      }
    }
  };

  const changeBrightness = (next) => {
    setBrightness(Math.max(0.3, Math.min(1.5, Number(next))));
  };

  const skipBy = (seconds) => {
    const vid = videoRef.current;
    if (!vid) return;
    try {
      const target = vid.currentTime + seconds;
      if (vid.seekable && vid.seekable.length > 0) {
        const minT = vid.seekable.start(0);
        const maxT = vid.seekable.end(vid.seekable.length - 1);
        vid.currentTime = Math.max(minT, Math.min(maxT, target));
      } else {
        vid.currentTime = Math.max(0, target);
      }
    } catch {}
  };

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

  useImperativeHandle(ref, () => ({ toggleFullscreen, toggleRecording, togglePiP, pauseStream, recording }));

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

    timer = setTimeout(fail, 6500); // stream connection timeout

    const proxySrc = `/api/stream?url=${encodeURIComponent(src)}`;
    const initialSrc = src.startsWith('http://') ? proxySrc : src;
    let triedProxy = src.startsWith('http://');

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
        hls.loadSource(initialSrc);
        hls.attachMedia(el);
        hls.on(Hls.Events.MANIFEST_PARSED, (_, data) => {
          const levels = data?.levels || [];
          const videoLevels = levels
            .map((l, idx) => ({ l, idx }))
            .filter(({ l }) => (l.width || 0) > 0 || (l.height || 0) > 0 || Boolean(l.videoCodec));
          setHasLevels(videoLevels.length > 1);
          if (videoLevels.length > 0 && levels[hls.currentLevel] && !levels[hls.currentLevel].width) {
            const preferred = videoLevels.find(({ l }) => (l.height || 0) >= 480) || videoLevels[0];
            hls.currentLevel = preferred.idx;
          }
          el.play().catch(() => {});
        });
        hls.on(Hls.Events.FRAG_BUFFERED, ok);
        hls.on(Hls.Events.ERROR, (_, d) => {
          if (!d.fatal) return;
          if (!triedProxy && !done) {
            triedProxy = true;
            clearTimeout(timer);
            timer = setTimeout(fail, 6500);
            hls.loadSource(proxySrc);
            return;
          }
          if (d.type === Hls.ErrorTypes.MEDIA_ERROR && tries++ < 2) return hls.recoverMediaError();
          if (d.type === Hls.ErrorTypes.NETWORK_ERROR && tries++ < 1) return hls.startLoad();
          if (done) setState('offline');
          else fail();
        });
      } else {
        const onNativeError = () => {
          if (!triedProxy && !done) {
            triedProxy = true;
            clearTimeout(timer);
            timer = setTimeout(fail, 6500);
            el.src = proxySrc;
            el.play().catch(() => {});
            return;
          }
          fail();
        };
        el.src = initialSrc; // Safari native HLS
        el.addEventListener('playing', ok);
        el.addEventListener('error', onNativeError);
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
    <div className="w-full">
      <div
        ref={wrapRef}
        className="relative aspect-video max-h-[72vh] w-full overflow-hidden bg-black md:rounded-2xl [&:fullscreen]:max-h-none [&:fullscreen]:rounded-none"
      >
        <video
          ref={videoRef}
          controls
          playsInline
          autoPlay
          style={{ filter: `brightness(${brightness})` }}
          className="h-full w-full"
        />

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
          onClick={togglePiP}
          disabled={state !== 'playing'}
          title="Picture-in-Picture"
          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold transition disabled:opacity-40 ${
            pipActive ? 'bg-accent text-white' : 'bg-white/10 text-white hover:bg-accent'
          }`}
        >
          PiP
        </button>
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

      {/* Skip, Volume & Brightness Control Bar */}
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-line bg-panel/90 px-3 py-2 text-xs text-white">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => skipBy(-10)}
            className="rounded-lg border border-line bg-ink px-2.5 py-1 font-semibold hover:border-accent"
          >
            ⏪ -10s
          </button>
          <button
            type="button"
            onClick={() => skipBy(10)}
            className="rounded-lg border border-line bg-ink px-2.5 py-1 font-semibold hover:border-accent"
          >
            +10s ⏩
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={toggleMute}
              aria-label="Toggle mute"
              className="rounded border border-line bg-ink px-2 py-0.5 font-semibold hover:border-accent"
            >
              {muted || volume === 0 ? '🔇' : '🔊'}
            </button>
            <button
              type="button"
              onClick={() => changeVolume(volume - 0.1)}
              aria-label="Decrease volume"
              className="rounded border border-line bg-ink px-2 py-0.5 font-bold hover:border-accent"
            >
              -
            </button>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={muted ? 0 : volume}
              onChange={(e) => changeVolume(e.target.value)}
              aria-label="Volume"
              className="w-16 accent-[#E50914] sm:w-20"
            />
            <button
              type="button"
              onClick={() => changeVolume(volume + 0.1)}
              aria-label="Increase volume"
              className="rounded border border-line bg-ink px-2 py-0.5 font-bold hover:border-accent"
            >
              +
            </button>
            <span className="w-8 text-right text-[11px] text-white/70">
              {Math.round((muted ? 0 : volume) * 100)}%
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <span title="Brightness">☀️</span>
            <button
              type="button"
              onClick={() => changeBrightness(brightness - 0.1)}
              aria-label="Decrease brightness"
              className="rounded border border-line bg-ink px-2 py-0.5 font-bold hover:border-accent"
            >
              -
            </button>
            <input
              type="range"
              min="0.3"
              max="1.5"
              step="0.05"
              value={brightness}
              onChange={(e) => changeBrightness(e.target.value)}
              aria-label="Brightness"
              className="w-16 accent-[#E50914] sm:w-20"
            />
            <button
              type="button"
              onClick={() => changeBrightness(brightness + 0.1)}
              aria-label="Increase brightness"
              className="rounded border border-line bg-ink px-2 py-0.5 font-bold hover:border-accent"
            >
              +
            </button>
            <span className="w-9 text-right text-[11px] text-white/70">
              {Math.round(brightness * 100)}%
            </span>
          </div>
        </div>
      </div>
    </div>
  );
});

export default Player;
