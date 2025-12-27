'use client';

import { useState, useEffect, useRef } from 'react';

interface Stream {
  id: number;
  title: string;
  videoId: string;
}

interface YTPlayer {
  loadVideoById: (videoId: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  stopVideo: () => void;
  setVolume: (volume: number) => void;
  isMuted: () => boolean;
  mute: () => void;
  unMute: () => void;
}

declare global {
  interface Window {
    YT: {
      Player: new (
        elementId: string,
        options: {
          height: string;
          width: string;
          playerVars: Record<string, number>;
          events: {
            onReady: (event: { target: YTPlayer }) => void;
            onStateChange: (event: { data: number }) => void;
            onError: (event: { data: number }) => void;
          };
        }
      ) => YTPlayer;
      PlayerState: {
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
        ENDED: number;
      };
    };
    onYouTubeIframeAPIReady: () => void;
  }
}

export default function Home() {
  const [streams, setStreams] = useState<Stream[]>([]);
  const [currentStreamIndex, setCurrentStreamIndex] = useState<number>(-1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [volume, setVolume] = useState(100);
  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState('');
  const [playerStatus, setPlayerStatus] = useState<{
    text: string;
    className: string;
  }>({ text: 'Ready', className: 'text-sm text-slate-400 mb-8' });

  const playerRef = useRef<YTPlayer | null>(null);
  const isApiReadyRef = useRef(false);

  useEffect(() => {
    const tag = document.createElement('script');
    tag.src = 'https://www.youtube.com/iframe_api';
    const firstScriptTag = document.getElementsByTagName('script')[0];
    firstScriptTag.parentNode?.insertBefore(tag, firstScriptTag);

    window.onYouTubeIframeAPIReady = () => {
      isApiReadyRef.current = true;
      initPlayer();
    };

    createVisualizerBars();

    return () => {
      if (playerRef.current) {
        playerRef.current.stopVideo();
      }
    };
  }, []);

  const initPlayer = () => {
    playerRef.current = new window.YT.Player('yt-player', {
      height: '1',
      width: '1',
      playerVars: {
        playsinline: 1,
        controls: 0,
        disablekb: 1,
      },
      events: {
        onReady: handlePlayerReady,
        onStateChange: handlePlayerStateChange,
        onError: handlePlayerError,
      },
    });
  };

  const handlePlayerReady = () => {
    if (playerRef.current) {
      playerRef.current.setVolume(volume);
    }
  };

  const handlePlayerStateChange = (event: { data: number }) => {
    if (event.data === window.YT.PlayerState.PLAYING) {
      setIsPlaying(true);
      setPlayerStatus({
        text: 'Playing Live',
        className: 'text-sm text-green-400 mb-8 font-medium animate-pulse',
      });
      startVisualizer();
    } else if (event.data === window.YT.PlayerState.PAUSED) {
      setIsPlaying(false);
      setPlayerStatus({
        text: 'Paused',
        className: 'text-sm text-slate-400 mb-8',
      });
      stopVisualizer();
    } else if (event.data === window.YT.PlayerState.BUFFERING) {
      setPlayerStatus({
        text: 'Buffering...',
        className: 'text-sm text-yellow-400 mb-8',
      });
    } else if (event.data === window.YT.PlayerState.ENDED) {
      setIsPlaying(false);
      setPlayerStatus({
        text: 'Stream Ended',
        className: 'text-sm text-red-400 mb-8',
      });
      stopVisualizer();
    }
  };

  const handlePlayerError = (event: { data: number }) => {
    console.error('Player Error:', event.data);
    setPlayerStatus({
      text: 'Error playing stream (Restricted?)',
      className: 'text-sm text-red-500 mb-8',
    });
    stopVisualizer();
  };

  const extractVideoID = (url: string): string | false => {
    const regExp = /^.*((youtu.be\/)|(v\/)|(\/u\/\w\/)|(embed\/)|(watch\?))\??v?=?([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[7].length === 11 ? match[7] : false;
  };

  const addStream = () => {
    const url = urlInput.trim();
    if (!url) return;

    const videoId = extractVideoID(url);
    if (!videoId) {
      setError('Invalid YouTube URL');
      return;
    }

    const streamCount = streams.length + 1;
    const newStream: Stream = {
      id: Date.now(),
      title: `Live Stream ${streamCount} (${videoId})`,
      videoId: videoId,
    };

    const updatedStreams = [...streams, newStream];
    setStreams(updatedStreams);
    setUrlInput('');
    setError('');

    if (updatedStreams.length === 1) {
      playStream(0, updatedStreams);
    }
  };

  const playStream = (index: number, streamsList = streams) => {
    if (index < 0 || index >= streamsList.length) return;

    setCurrentStreamIndex(index);
    const stream = streamsList[index];

    if (playerRef.current && playerRef.current.loadVideoById) {
      playerRef.current.loadVideoById(stream.videoId);
    }
  };

  const deleteStream = (id: number, event: React.MouseEvent) => {
    event.stopPropagation();
    const index = streams.findIndex((s) => s.id === id);
    if (index === -1) return;

    const updatedStreams = streams.filter((s) => s.id !== id);
    setStreams(updatedStreams);

    if (index === currentStreamIndex) {
      if (updatedStreams.length > 0) {
        const newIndex = index >= updatedStreams.length ? updatedStreams.length - 1 : index;
        playStream(newIndex, updatedStreams);
      } else {
        if (playerRef.current) {
          playerRef.current.stopVideo();
        }
        setCurrentStreamIndex(-1);
      }
    } else if (index < currentStreamIndex) {
      setCurrentStreamIndex((prev) => prev - 1);
    }
  };

  const togglePlayPause = () => {
    if (!playerRef.current) return;
    if (isPlaying) {
      playerRef.current.pauseVideo();
    } else {
      playerRef.current.playVideo();
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Number(e.target.value);
    setVolume(val);
    if (playerRef.current) {
      playerRef.current.setVolume(val);
      if (val === 0) {
        if (!playerRef.current.isMuted()) playerRef.current.mute();
      } else {
        if (playerRef.current.isMuted()) playerRef.current.unMute();
      }
    }
  };

  const createVisualizerBars = () => {
    const visualizer = document.getElementById('visualizer');
    if (!visualizer) return;

    visualizer.innerHTML = '';
    const barCount = 12;
    for (let i = 0; i < barCount; i++) {
      const bar = document.createElement('div');
      bar.className = 'w-1.5 bg-blue-400 rounded-full visualizer-bar';
      const h = Math.floor(Math.random() * 40) + 30;
      bar.style.height = `${h}%`;
      bar.style.animationDuration = `${0.5 + Math.random() * 0.5}s`;
      bar.style.animationPlayState = 'paused';
      visualizer.appendChild(bar);
    }
  };

  const startVisualizer = () => {
    const visualizer = document.getElementById('visualizer');
    if (!visualizer) return;
    visualizer.classList.remove('opacity-50');
    visualizer.classList.add('opacity-100');
    const bars = document.querySelectorAll('.visualizer-bar');
    bars.forEach((bar) => {
      (bar as HTMLElement).style.animationPlayState = 'running';
    });
  };

  const stopVisualizer = () => {
    const visualizer = document.getElementById('visualizer');
    if (!visualizer) return;
    visualizer.classList.remove('opacity-100');
    visualizer.classList.add('opacity-50');
    const bars = document.querySelectorAll('.visualizer-bar');
    bars.forEach((bar) => {
      (bar as HTMLElement).style.animationPlayState = 'paused';
    });
  };

  const addLofi = () => {
    setUrlInput('https://www.youtube.com/watch?v=jfKfPfyJRdk');
    setTimeout(() => addStream(), 100);
  };

  const addNews = () => {
    setUrlInput('https://www.youtube.com/watch?v=9Auq9mYxFEE');
    setTimeout(() => addStream(), 100);
  };

  const currentStream = currentStreamIndex >= 0 ? streams[currentStreamIndex] : null;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-200 flex flex-col font-sans">
      <style jsx>{`
        @keyframes bounce {
          0%,
          100% {
            height: 10%;
          }
          50% {
            height: 100%;
          }
        }
        .visualizer-bar {
          animation: bounce 1s infinite ease-in-out;
        }
        #yt-player-container {
          position: absolute;
          top: -9999px;
          left: -9999px;
          width: 1px;
          height: 1px;
          opacity: 0;
          pointer-events: none;
          overflow: hidden;
        }
      `}</style>

      {/* Header */}
      <header className="p-6 border-b border-slate-700 bg-slate-800/50 backdrop-blur-md sticky top-0 z-10">
        <div className="max-w-3xl mx-auto flex justify-between items-center">
          <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-emerald-400 bg-clip-text text-transparent">
            StreamAudio
          </h1>
          <div className="text-xs text-slate-400 font-mono">Audio Mode</div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-grow p-6 w-full max-w-3xl mx-auto flex flex-col gap-8">
        {/* Input Section */}
        <section className="bg-slate-800 rounded-xl p-6 shadow-lg border border-slate-700">
          <label htmlFor="url-input" className="block text-sm font-medium text-slate-400 mb-2">
            Add YouTube Live Stream URL
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              id="url-input"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              onKeyPress={(e) => e.key === 'Enter' && addStream()}
              className="flex-grow bg-slate-900 border border-slate-600 rounded-lg px-4 py-2 text-white focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-colors placeholder-slate-600"
              placeholder="https://www.youtube.com/watch?v=..."
            />
            <button
              onClick={addStream}
              className="bg-blue-600 hover:bg-blue-500 text-white px-6 py-2 rounded-lg font-medium transition-colors cursor-pointer"
            >
              Add
            </button>
          </div>
          {error && <p className="text-red-400 text-sm mt-2">{error}</p>}
          <div className="mt-4 flex gap-2 text-xs text-slate-400">
            <span>Try:</span>
            <button onClick={addLofi} className="text-blue-400 hover:text-blue-300 underline cursor-pointer">
              Lofi Girl
            </button>
            <span>|</span>
            <button onClick={addNews} className="text-blue-400 hover:text-blue-300 underline cursor-pointer">
              Sky News
            </button>
          </div>
        </section>

        {/* Player Display */}
        {currentStream && (
          <section className="bg-slate-800 rounded-xl p-8 shadow-xl border border-slate-700 text-center relative overflow-hidden">
            <div className="absolute inset-0 bg-blue-500/5 pointer-events-none" />

            <div className="relative z-10">
              <h2 className="text-xl font-semibold text-white mb-1 truncate">{currentStream.title}</h2>
              <p className={playerStatus.className}>{playerStatus.text}</p>

              {/* Audio Visualizer */}
              <div id="visualizer" className="h-16 flex justify-center items-center gap-1 mb-8 opacity-50" />

              {/* Controls */}
              <div className="flex flex-col gap-6 items-center">
                <div className="flex items-center gap-6">
                  <button
                    onClick={togglePlayPause}
                    className="w-16 h-16 flex items-center justify-center bg-blue-600 hover:bg-blue-500 rounded-full text-white shadow-lg shadow-blue-900/50 transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isPlaying ? (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-8 w-8"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M10 9v6m4-6v6m7-3a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    ) : (
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-8 w-8 ml-1"
                        fill="none"
                        viewBox="0 0 24 24"
                        stroke="currentColor"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z"
                        />
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                        />
                      </svg>
                    )}
                  </button>
                </div>

                {/* Volume Control */}
                <div className="w-full max-w-xs flex items-center gap-3 text-slate-400">
                  <svg
                    xmlns="http://www.w3.org/2000/svg"
                    className="h-5 w-5"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15.536 8.464a5 5 0 010 7.072m2.828-9.9a9 9 0 010 12.728M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z"
                    />
                  </svg>
                  <input
                    type="range"
                    id="volume-slider"
                    min="0"
                    max="100"
                    value={volume}
                    onChange={handleVolumeChange}
                    className="w-full h-2 bg-slate-700 rounded-lg appearance-none cursor-pointer accent-blue-500"
                  />
                </div>
              </div>
            </div>
          </section>
        )}

        {/* Playlist */}
        <section className="flex-grow">
          <h3 className="text-lg font-semibold text-slate-300 mb-4 border-b border-slate-700 pb-2">
            Your Streams
          </h3>
          <div className="space-y-2">
            {streams.length === 0 ? (
              <div className="text-center py-10 text-slate-500 bg-slate-800/30 rounded-lg border border-dashed border-slate-700">
                <p>No streams added yet.</p>
              </div>
            ) : (
              streams.map((stream, index) => {
                const isActive = index === currentStreamIndex;
                return (
                  <div
                    key={stream.id}
                    onClick={() => playStream(index)}
                    className={`flex justify-between items-center p-3 rounded-lg border cursor-pointer transition-all ${
                      isActive
                        ? 'bg-blue-900/30 border-blue-500/50 shadow-md'
                        : 'bg-slate-800 border-slate-700 hover:border-slate-600 hover:bg-slate-750'
                    }`}
                  >
                    <div className="flex items-center gap-3 overflow-hidden">
                      <div
                        className={`flex-shrink-0 w-8 h-8 rounded-full flex items-center justify-center ${
                          isActive ? 'bg-blue-500 text-white' : 'bg-slate-700 text-slate-400'
                        }`}
                      >
                        {isActive ? (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4 animate-pulse"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.414z"
                              clipRule="evenodd"
                            />
                          </svg>
                        ) : (
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            className="h-4 w-4"
                            viewBox="0 0 20 20"
                            fill="currentColor"
                          >
                            <path
                              fillRule="evenodd"
                              d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z"
                              clipRule="evenodd"
                            />
                          </svg>
                        )}
                      </div>
                      <span
                        className={`truncate text-sm font-medium ${
                          isActive ? 'text-blue-300' : 'text-slate-300'
                        }`}
                      >
                        {stream.title}
                      </span>
                    </div>
                    <button
                      onClick={(e) => deleteStream(stream.id, e)}
                      className="text-slate-500 hover:text-red-400 p-2 rounded hover:bg-slate-700 transition-colors"
                    >
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        className="h-4 w-4"
                        viewBox="0 0 20 20"
                        fill="currentColor"
                      >
                        <path
                          fillRule="evenodd"
                          d="M9 2a1 1 0 00-.894.553L7.382 4H4a1 1 0 000 2v10a2 2 0 002 2h8a2 2 0 002-2V6a1 1 0 100-2h-3.382l-.724-1.447A1 1 0 0011 2H9zM7 8a1 1 0 012 0v6a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v6a1 1 0 102 0V8a1 1 0 00-1-1z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </button>
                  </div>
                );
              })
            )}
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="p-6 text-center text-slate-500 text-sm border-t border-slate-800">
        <p>StreamAudio &copy; 2025 - Lightweight YouTube Audio Player</p>
      </footer>

      {/* Hidden YouTube Player Container */}
      <div id="yt-player-container">
        <div id="yt-player" />
      </div>
    </div>
  );
}
