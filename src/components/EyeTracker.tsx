import React, { useRef, useEffect, useState } from 'react';
import { motion } from 'motion/react';
import { Camera, Eye, VideoOff, Activity } from 'lucide-react';
import { useCognitiveSystem } from '../lib/CognitiveProvider';
import { cn } from '../lib/utils';

export const EyeTracker: React.FC = () => {
  const { eyeTrackingActive, setEyeTrackingActive, updateMetrics, theme } = useCognitiveSystem();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [focusScore, setFocusScore] = useState(100);
  const [displayIntensities, setDisplayIntensities] = useState<number[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const lastIntensityRef = useRef<number[]>([]);

  const startTracking = async () => {
    try {
      const s = await navigator.mediaDevices.getUserMedia({ video: { width: 160, height: 120 } });
      setStream(s);
      if (videoRef.current) videoRef.current.srcObject = s;
      setEyeTrackingActive(true);
      setErrorMsg(null);
    } catch (err) {
      console.error("Camera access denied:", err);
      setErrorMsg("Camera access denied. Please verify permissions.");
    }
  };

  const stopTracking = () => {
    stream?.getTracks().forEach(t => t.stop());
    setStream(null);
    setEyeTrackingActive(false);
  };

  useEffect(() => {
    if (!eyeTrackingActive || !videoRef.current || !canvasRef.current) return;

    let frameId: number;
    const canvas = canvasRef.current;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    
    const checkFocus = () => {
      if (!ctx || !videoRef.current) return;
      
      ctx.drawImage(videoRef.current, 0, 0, canvas.width, canvas.height);
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const data = imageData.data;
      
      // Simplified "Gaze Stability" detection using frame-to-frame intensity variance
      let intensitySum = 0;
      const currentIntensities: number[] = [];
      
      // Sample a grid in the center (where eyes likely are)
      for (let y = 30; y < 90; y += 10) {
        for (let x = 40; x < 120; x += 10) {
          const idx = (y * canvas.width + x) * 4;
          const r = data[idx];
          const g = data[idx+1];
          const b = data[idx+2];
          const intensity = (r + g + b) / 3;
          currentIntensities.push(intensity);
          intensitySum += intensity;
        }
      }

      if (lastIntensityRef.current.length > 0) {
        let totalDiff = 0;
        for (let i = 0; i < currentIntensities.length; i++) {
          totalDiff += Math.abs(currentIntensities[i] - lastIntensityRef.current[i]);
        }
        
        // High difference = high eye/head movement = lower gaze stability
        const stability = Math.max(0, 100 - (totalDiff / 2));
        setFocusScore(prev => (prev * 0.9) + (stability * 0.1)); // Smoothing
        
        updateMetrics({ 
          gazeStability: focusScore
        });
      }

      lastIntensityRef.current = currentIntensities;
      setDisplayIntensities([...currentIntensities]);
      frameId = requestAnimationFrame(checkFocus);
    };

    frameId = requestAnimationFrame(checkFocus);
    return () => cancelAnimationFrame(frameId);
  }, [eyeTrackingActive, updateMetrics, focusScore]);

  return (
    <div className={cn(
      "p-6 rounded-[2.5rem] border-2 transition-all overflow-hidden relative",
      eyeTrackingActive 
        ? (theme === 'dark' ? "bg-zinc-900 border-blue-500/30" : "bg-blue-50 border-blue-200") 
        : (theme === 'dark' ? "bg-zinc-950 border-zinc-900" : "bg-zinc-50 border-zinc-100")
    )}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            "w-10 h-10 rounded-2xl flex items-center justify-center transition-colors",
            eyeTrackingActive ? "bg-blue-500 text-white" : "bg-zinc-800 text-zinc-500"
          )}>
            {eyeTrackingActive ? <Eye className="w-5 h-5 animate-pulse" /> : <VideoOff className="w-5 h-5" />}
          </div>
          <div>
            <h3 className="text-sm font-black uppercase tracking-tight">Biological Focus Sync</h3>
            <p className="text-[10px] text-zinc-500 font-bold uppercase tracking-widest">
              {errorMsg ? <span className="text-red-400">{errorMsg}</span> : (eyeTrackingActive ? "Bio-Analysis Stream Active" : "Inertia detection standby")}
            </p>
          </div>
        </div>

        <button
          onClick={eyeTrackingActive ? stopTracking : startTracking}
          className={cn(
            "px-4 py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95",
            eyeTrackingActive 
              ? "bg-red-500/10 text-red-500 border border-red-500/20" 
              : "bg-blue-600 text-white shadow-lg shadow-blue-500/20"
          )}
        >
          {eyeTrackingActive ? "Stop Tracker" : "Enable Tracking"}
        </button>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="relative rounded-2xl overflow-hidden bg-black border border-zinc-800 h-24">
          <video 
            ref={videoRef} 
            autoPlay 
            muted 
            playsInline 
            className={cn("w-full h-full object-cover grayscale opacity-40", !eyeTrackingActive && "hidden")} 
          />
          <canvas ref={canvasRef} width="160" height="120" className="hidden" />
          
          {/* Real-time Focus Heatmap / Points */}
          {eyeTrackingActive && (
            <div className="absolute inset-0 grid grid-cols-8 grid-rows-6 pointer-events-none opacity-50">
              {displayIntensities.map((intensity, i) => (
                <div 
                  key={i} 
                  className="transition-colors duration-200"
                  style={{ 
                    backgroundColor: `rgba(59, 130, 246, ${Math.min(0.5, intensity / 255)})`,
                    border: '0.5px solid rgba(59, 130, 246, 0.1)'
                  }} 
                />
              ))}
            </div>
          )}

          {!eyeTrackingActive && (
            <div className="absolute inset-0 flex flex-col items-center justify-center text-zinc-700">
               <Camera className="w-6 h-6 mb-2" />
               <span className="text-[8px] font-black uppercase">Cam Offline</span>
            </div>
          )}
        </div>

        <div className="flex flex-col justify-center space-y-2">
           <div className="flex items-center gap-2">
              <Activity className={cn("w-3 h-3", focusScore > 70 ? "text-green-500" : "text-yellow-500")} />
              <span className="text-[10px] font-black uppercase text-zinc-500">Gaze Stability</span>
           </div>
           <div className="text-2xl font-black">{Math.round(focusScore)}%</div>
           <div className="w-full h-1 bg-zinc-800 rounded-full overflow-hidden">
              <motion.div 
                className="h-full bg-blue-500"
                animate={{ width: `${focusScore}%` }}
              />
           </div>
        </div>
      </div>
    </div>
  );
};
