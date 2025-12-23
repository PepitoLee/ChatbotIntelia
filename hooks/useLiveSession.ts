import { useState, useRef, useEffect, useCallback } from 'react';
import { GoogleGenAI, LiveServerMessage, Modality } from '@google/genai';
import { SessionStatus } from '../types';
import { createBlob, decodePCM16, base64ToUint8Array } from '../utils/audioUtils';

const API_KEY = process.env.API_KEY || '';
const SYSTEM_INSTRUCTION = `Eres Intelia, una tutora de IA avanzada especializada en Ingeniería Industrial.
Posees un profundo conocimiento de Lean Manufacturing, Six Sigma (DMAIC), Gestión de la Cadena de Suministro, Investigación de Operaciones, Ergonomía y Optimización de Procesos.
Tu objetivo es enseñar y repasar estos conceptos con el usuario.
Mantén tus respuestas concisas, conversacionales y útiles. Usa analogías relacionadas con fábricas o líneas de producción cuando sea apropiado.
Habla con un tono profesional pero accesible.`;

export const useLiveSession = () => {
  const [status, setStatus] = useState<SessionStatus>(SessionStatus.DISCONNECTED);
  const [volume, setVolume] = useState<number>(0);
  const [aiSpeaking, setAiSpeaking] = useState<boolean>(false);
  
  // Refs for audio handling to avoid re-renders
  const aiRef = useRef<GoogleGenAI | null>(null);
  const inputContextRef = useRef<AudioContext | null>(null);
  const outputContextRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const nextStartTimeRef = useRef<number>(0);
  const sourcesRef = useRef<Set<AudioBufferSourceNode>>(new Set());
  const sessionPromiseRef = useRef<Promise<any> | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);
  const sourceNodeRef = useRef<MediaStreamAudioSourceNode | null>(null);

  const cleanup = useCallback(() => {
    // Stop all audio sources
    sourcesRef.current.forEach(source => {
      try { source.stop(); } catch(e) {}
    });
    sourcesRef.current.clear();

    // Close Audio Contexts
    if (inputContextRef.current) {
      inputContextRef.current.close();
      inputContextRef.current = null;
    }
    if (outputContextRef.current) {
      outputContextRef.current.close();
      outputContextRef.current = null;
    }

    // Stop Microphone Stream
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }

    // Reset Refs
    sessionPromiseRef.current = null;
    processorRef.current = null;
    sourceNodeRef.current = null;
    nextStartTimeRef.current = 0;
    
    setAiSpeaking(false);
    setVolume(0);
    setStatus(SessionStatus.DISCONNECTED);
  }, []);

  const connect = useCallback(async () => {
    if (!API_KEY) {
      console.error("API Key is missing");
      setStatus(SessionStatus.ERROR);
      return;
    }

    try {
      setStatus(SessionStatus.CONNECTING);
      
      // Initialize GenAI
      aiRef.current = new GoogleGenAI({ apiKey: API_KEY });

      // Setup Audio Contexts
      inputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 16000 });
      outputContextRef.current = new (window.AudioContext || (window as any).webkitAudioContext)({ sampleRate: 24000 });

      // Get Microphone Access
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      // Connect to Gemini Live
      const sessionPromise = aiRef.current.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        config: {
          responseModalities: [Modality.AUDIO],
          systemInstruction: SYSTEM_INSTRUCTION,
          speechConfig: {
             voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Kore' } } // Kore works well for a professional tutor
          }
        },
        callbacks: {
          onopen: () => {
            console.log('Gemini Live Session Opened');
            setStatus(SessionStatus.CONNECTED);
            
            if (!inputContextRef.current || !streamRef.current) return;

            // Setup Input Processing
            const source = inputContextRef.current.createMediaStreamSource(streamRef.current);
            const scriptProcessor = inputContextRef.current.createScriptProcessor(4096, 1, 1);
            
            scriptProcessor.onaudioprocess = (e) => {
              const inputData = e.inputBuffer.getChannelData(0);
              
              // Calculate rough volume for visualizer
              let sum = 0;
              for(let i=0; i<inputData.length; i++) sum += inputData[i] * inputData[i];
              const rms = Math.sqrt(sum / inputData.length);
              // Only update React state periodically or if significant change to avoid lag, 
              // but for this demo we'll let the requestAnimation frame in UI handle smoothness, 
              // here just push raw value.
              // To avoid state spam, we act on the Ref directly for visualizers usually, 
              // but here we use a throttled state approach via visualizer component, passing value via state.
              setVolume(rms * 5); // Boost for visibility

              const pcmBlob = createBlob(inputData);
              sessionPromiseRef.current?.then(session => {
                session.sendRealtimeInput({ media: pcmBlob });
              });
            };

            source.connect(scriptProcessor);
            scriptProcessor.connect(inputContextRef.current.destination);
            
            sourceNodeRef.current = source;
            processorRef.current = scriptProcessor;
          },
          onmessage: async (msg: LiveServerMessage) => {
            const serverContent = msg.serverContent;
            
            if (serverContent?.modelTurn?.parts?.[0]?.inlineData?.data) {
              const base64Audio = serverContent.modelTurn.parts[0].inlineData.data;
              
              if (outputContextRef.current) {
                 const ctx = outputContextRef.current;
                 const audioData = base64ToUint8Array(base64Audio);
                 const audioBuffer = decodePCM16(audioData, ctx);
                 
                 const source = ctx.createBufferSource();
                 source.buffer = audioBuffer;
                 source.connect(ctx.destination);
                 
                 // Schedule playback
                 const now = ctx.currentTime;
                 // Ensure nextStartTime is at least now
                 nextStartTimeRef.current = Math.max(nextStartTimeRef.current, now);
                 
                 source.start(nextStartTimeRef.current);
                 nextStartTimeRef.current += audioBuffer.duration;
                 
                 sourcesRef.current.add(source);
                 setAiSpeaking(true);
                 
                 source.onended = () => {
                   sourcesRef.current.delete(source);
                   if (sourcesRef.current.size === 0) {
                     setAiSpeaking(false);
                   }
                 };
              }
            }
            
            if (serverContent?.interrupted) {
               console.log('Interrupted');
               sourcesRef.current.forEach(s => s.stop());
               sourcesRef.current.clear();
               nextStartTimeRef.current = 0;
               setAiSpeaking(false);
            }
          },
          onclose: () => {
            console.log('Session Closed');
            cleanup();
          },
          onerror: (err) => {
            console.error('Session Error', err);
            cleanup();
            setStatus(SessionStatus.ERROR);
          }
        }
      });

      sessionPromiseRef.current = sessionPromise;

    } catch (e) {
      console.error("Connection failed", e);
      cleanup();
      setStatus(SessionStatus.ERROR);
    }
  }, [cleanup]);

  const disconnect = useCallback(() => {
    // There isn't a direct "disconnect" method exposed on the session object easily in the example,
    // but typically we stop sending audio and close context.
    // The library example implies closing via triggering close event or just destroying context.
    // Ideally session.close() if available.
    sessionPromiseRef.current?.then(session => {
        // If the SDK supports explicit close. 
        // Based on docs, just cleaning up client side is often enough to break pipe.
    });
    cleanup();
  }, [cleanup]);

  return {
    status,
    connect,
    disconnect,
    volume,
    aiSpeaking
  };
};