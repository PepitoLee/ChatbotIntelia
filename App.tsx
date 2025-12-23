import React from 'react';
import { useLiveSession } from './hooks/useLiveSession';
import Visualizer from './components/Visualizer';
import { SessionStatus } from './types';

const App: React.FC = () => {
  const { status, connect, disconnect, volume, aiSpeaking } = useLiveSession();

  const handleToggleConnection = () => {
    if (status === SessionStatus.CONNECTED || status === SessionStatus.CONNECTING) {
      disconnect();
    } else {
      connect();
    }
  };

  return (
    <div className="min-h-screen bg-white text-slate-900 flex flex-col items-center justify-between p-6 relative overflow-hidden">

      {/* Background Ambience */}
      <div className="absolute top-[-20%] left-[-10%] w-[500px] h-[500px] bg-violet-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob"></div>
      <div className="absolute top-[-20%] right-[-10%] w-[500px] h-[500px] bg-fuchsia-200 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-blob animation-delay-2000"></div>

      {/* Header */}
      <header className="w-full max-w-md flex justify-between items-center z-10 mt-4">
        <div className="text-2xl font-bold tracking-tight text-violet-600 flex items-center gap-2">
          {/* Small Logo Icon */}
          <img src="/logo.png" alt="Intelia Logo" className="w-10 h-10 object-contain" />
          Intelia
        </div>
        <div className="text-sm font-medium text-slate-400 bg-slate-100 px-3 py-1 rounded-full">
          industrial Eng. Tutor
          Tutor de Ing. Industrial
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col justify-center items-center w-full max-w-md z-10 relative">

        {/* Dynamic Status Text */}
        <div className="mb-8 h-16 flex items-center justify-center text-center">
          {status === SessionStatus.DISCONNECTED && (
            <h2 className="text-3xl font-light text-slate-800 animate-fade-in">
              ¿Cómo te puedo ayudar a optimizar?
            </h2>
          )}
          {status === SessionStatus.CONNECTING && (
            <h2 className="text-2xl font-light text-violet-500 animate-pulse">
              Conectando con Intelia...
            </h2>
          )}
          {status === SessionStatus.CONNECTED && (
            <h2 className="text-3xl font-medium text-transparent bg-clip-text bg-gradient-to-r from-violet-600 to-fuchsia-600 transition-all duration-300">
              {aiSpeaking ? "Hablando..." : "Escuchando..."}
            </h2>
          )}
          {status === SessionStatus.ERROR && (
            <h2 className="text-2xl font-light text-red-500">
              Error de conexión. Intenta de nuevo.
            </h2>
          )}
        </div>

        {/* The "Orb" Visualizer */}
        <div className="w-full relative cursor-pointer" onClick={handleToggleConnection}>
          <Visualizer
            status={status}
            volume={volume}
            aiSpeaking={aiSpeaking}
          />
        </div>

        {/* Hints / Prompts */}
        {status === SessionStatus.DISCONNECTED && (
          <div className="mt-8 space-y-3 w-full opacity-0 animate-[fadeIn_0.5s_ease-out_0.5s_forwards]">
            <p className="text-xs font-bold text-slate-400 uppercase tracking-widest text-center mb-4">TEMAS SUGERIDOS</p>
            <div className="grid grid-cols-1 gap-3">
              <button className="text-left px-5 py-3 bg-slate-50 hover:bg-violet-50 rounded-xl text-slate-600 text-sm transition-colors border border-slate-100">
                "Explica DMAIC en Six Sigma."
              </button>
              <button className="text-left px-5 py-3 bg-slate-50 hover:bg-violet-50 rounded-xl text-slate-600 text-sm transition-colors border border-slate-100">
                "¿Cuál es el cuello de botella en este proceso?"
              </button>
              <button className="text-left px-5 py-3 bg-slate-50 hover:bg-violet-50 rounded-xl text-slate-600 text-sm transition-colors border border-slate-100">
                "Ayúdame a revisar principios de Lean Manufacturing."
              </button>
            </div>
          </div>
        )}

      </main>

      {/* Footer Controls */}
      <footer className="w-full max-w-md pb-8 z-10 flex justify-center">
        <button
          onClick={handleToggleConnection}
          className={`
            h-16 w-16 rounded-full flex items-center justify-center shadow-lg transition-all duration-300
            ${status === SessionStatus.CONNECTED
              ? 'bg-red-50 hover:bg-red-100 text-red-500 scale-100'
              : 'bg-violet-600 hover:bg-violet-700 text-white hover:scale-110'
            }
          `}
        >
          {status === SessionStatus.CONNECTED ? (
            // Stop Icon
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="6" y="6" width="12" height="12" rx="2" ry="2"></rect></svg>
          ) : (
            // Mic Icon
            <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M12 1a3 3 0 0 0-3 3v8a3 3 0 0 0 6 0V4a3 3 0 0 0-3-3z"></path><path d="M19 10v2a7 7 0 0 1-14 0v-2"></path><line x1="12" y1="19" x2="12" y2="23"></line><line x1="8" y1="23" x2="16" y2="23"></line></svg>
          )}
        </button>
      </footer>

      <style>{`
        @keyframes blob {
          0% { transform: translate(0px, 0px) scale(1); }
          33% { transform: translate(30px, -50px) scale(1.1); }
          66% { transform: translate(-20px, 20px) scale(0.9); }
          100% { transform: translate(0px, 0px) scale(1); }
        }
        .animate-blob {
          animation: blob 7s infinite;
        }
        .animation-delay-2000 {
          animation-delay: 2s;
        }
        @keyframes fadeIn {
          from { opacity: 0; transform: translateY(10px); }
          to { opacity: 1; transform: translateY(0); }
        }
      `}</style>
    </div>
  );
};

export default App;