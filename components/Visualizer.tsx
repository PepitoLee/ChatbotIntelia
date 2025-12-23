import React, { useEffect, useRef } from 'react';
import { SessionStatus } from '../types';

interface VisualizerProps {
  status: SessionStatus;
  volume: number; // Input volume (0-1)
  aiSpeaking: boolean;
}

const Visualizer: React.FC<VisualizerProps> = ({ status, volume, aiSpeaking }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // Color configuration
  const PRIMARY_COLOR = '139, 92, 246'; // Violet-500
  const SECONDARY_COLOR = '168, 85, 247'; // Purple-500
  
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationId: number;
    let time = 0;

    const render = () => {
      // Resize canvas to handle high DPI
      const dpr = window.devicePixelRatio || 1;
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width * dpr;
      canvas.height = rect.height * dpr;
      ctx.scale(dpr, dpr);

      const width = rect.width;
      const height = rect.height;
      const centerX = width / 2;
      const centerY = height / 2;

      ctx.clearRect(0, 0, width, height);

      // Animation Logic based on State
      if (status === SessionStatus.CONNECTING) {
        // Spinner loading state
        ctx.strokeStyle = `rgba(${PRIMARY_COLOR}, 0.5)`;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(centerX, centerY, 40, time, time + 4);
        ctx.stroke();
        time += 0.1;
      } 
      else if (status === SessionStatus.CONNECTED) {
        // Core Orb
        const baseRadius = 60;
        // If AI is speaking, it pulses automatically. If User is speaking, it reacts to volume.
        // We simulate AI speaking visual simply with a sine wave modulation if specific amplitude isn't available.
        const amplitude = aiSpeaking 
          ? (Math.sin(time * 0.1) + 1.5) * 0.3 // Artificial wave for AI
          : Math.min(volume, 1); // Real volume for user
        
        const currentRadius = baseRadius + (amplitude * 40);

        // Glow Layer 1 (Outer)
        const gradient1 = ctx.createRadialGradient(centerX, centerY, baseRadius * 0.5, centerX, centerY, currentRadius * 1.5);
        gradient1.addColorStop(0, `rgba(${PRIMARY_COLOR}, 0.1)`);
        gradient1.addColorStop(1, `rgba(${PRIMARY_COLOR}, 0)`);
        ctx.fillStyle = gradient1;
        ctx.beginPath();
        ctx.arc(centerX, centerY, currentRadius * 2, 0, Math.PI * 2);
        ctx.fill();

        // Main Blob (Organic Shape)
        ctx.fillStyle = `rgba(${SECONDARY_COLOR}, 0.9)`;
        ctx.beginPath();
        
        // Draw a blobby circle
        for (let i = 0; i <= 360; i += 5) {
          const angle = (i * Math.PI) / 180;
          // Noise factor
          const noise = Math.sin((i * 0.05) + time * 0.1) * (amplitude * 15);
          const r = currentRadius + noise;
          const x = centerX + Math.cos(angle) * r;
          const y = centerY + Math.sin(angle) * r;
          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.closePath();
        ctx.fill();

        // Inner Logo Geometry (The Z/A shape roughly)
        // We draw this white on top of the blob
        ctx.fillStyle = '#FFFFFF';
        ctx.save();
        ctx.translate(centerX - 30, centerY - 30);
        ctx.scale(0.6, 0.6); // Scale down the vector path 
        
        // Approximating the "Intelia" Logo geometric shape
        // It looks like a stylized 'A' or 'Z' made of blocks
        ctx.beginPath();
        // Top block
        ctx.rect(0, 0, 80, 20); 
        // Diagonal
        ctx.moveTo(80, 20);
        ctx.lineTo(20, 80);
        ctx.lineTo(0, 80);
        ctx.lineTo(60, 20);
        // Bottom block
        ctx.rect(20, 80, 80, 20);
        
        // Small square accents to match the "Intelia" pixels
        ctx.rect(80, 60, 20, 20);
        
        ctx.fill();
        ctx.restore();

        time += 0.2; // Speed of undulation
      } 
      else {
        // IDLE State - Gentle floating logo
        const floatY = Math.sin(time * 0.05) * 10;
        
        // Static Logo Color
        ctx.fillStyle = `rgb(${PRIMARY_COLOR})`;
        ctx.save();
        ctx.translate(centerX - 30, centerY - 30 + floatY);
        ctx.scale(0.6, 0.6);
        
        // Draw Logo again
        ctx.beginPath();
        ctx.rect(0, 0, 80, 20); 
        ctx.moveTo(80, 20);
        ctx.lineTo(20, 80);
        ctx.lineTo(0, 80);
        ctx.lineTo(60, 20);
        ctx.rect(20, 80, 80, 20);
        ctx.rect(80, 60, 20, 20);
        ctx.fill();
        ctx.restore();

        time += 0.5;
      }

      animationId = requestAnimationFrame(render);
    };

    render();

    return () => cancelAnimationFrame(animationId);
  }, [status, volume, aiSpeaking]);

  return (
    <canvas 
      ref={canvasRef} 
      className="w-full h-96 max-w-lg mx-auto"
      style={{ touchAction: 'none' }}
    />
  );
};

export default Visualizer;