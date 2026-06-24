import React, { useState, useEffect, useRef } from 'react';
import { 
  LogIn, 
  UserPlus, 
  Info, 
  CheckCircle, 
  AlertCircle, 
  Eye, 
  EyeOff, 
  Lock, 
  User, 
  UserCheck 
} from 'lucide-react';

interface AuthScreenProps {
  onAuthSuccess: (token: string, user: { id: number; username: string; nama_lengkap: string }) => void;
}

interface Point3D {
  x: number;
  y: number;
  z: number;
}

export default function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [isLogin, setIsLogin] = useState(true);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [namaLengkap, setNamaLengkap] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // 3D Particles Interactive Background Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animationFrameId: number;
    let width = canvas.width = window.innerWidth;
    let height = canvas.height = window.innerHeight;

    // Generate 3D points
    const numPoints = 85;
    const points: Point3D[] = [];
    for (let i = 0; i < numPoints; i++) {
      points.push({
        x: (Math.random() - 0.5) * 700,
        y: (Math.random() - 0.5) * 700,
        z: (Math.random() - 0.5) * 700
      });
    }

    // Capture mouse movement with interpolation variables
    let currentMouseX = 0;
    let currentMouseY = 0;
    let smoothMouseX = 0;
    let smoothMouseY = 0;

    const handleMouseMove = (e: MouseEvent) => {
      // Coordinates relative to the center of the viewport
      currentMouseX = e.clientX - window.innerWidth / 2;
      currentMouseY = e.clientY - window.innerHeight / 2;
    };

    const handleResize = () => {
      if (!canvas) return;
      width = canvas.width = window.innerWidth;
      height = canvas.height = window.innerHeight;
    };

    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('resize', handleResize);

    const render = () => {
      ctx.clearRect(0, 0, width, height);

      // Smooth damp/lerp mouse rotation multipliers
      smoothMouseX += (currentMouseX - smoothMouseX) * 0.05;
      smoothMouseY += (currentMouseY - smoothMouseY) * 0.05;

      // Calculate automatic slow rotation speed combined with mouse influence
      const rotSpeedY = 0.0012 + (smoothMouseX * 0.000008);
      const rotSpeedX = 0.0008 + (smoothMouseY * 0.000008);

      const cosY = Math.cos(rotSpeedY);
      const sinY = Math.sin(rotSpeedY);
      const cosX = Math.cos(rotSpeedX);
      const sinX = Math.sin(rotSpeedX);

      const projected: { sx: number; sy: number; sz: number; alpha: number }[] = [];
      const focalLength = 400;

      // Transform coordinates and project to 2D
      for (let i = 0; i < points.length; i++) {
        const p = points[i];

        // 3D Rotation Y-Axis
        let x1 = p.x * cosY - p.z * sinY;
        let z1 = p.z * cosY + p.x * sinY;

        // 3D Rotation X-Axis
        let y2 = p.y * cosX - z1 * sinX;
        let z2 = z1 * cosX + p.y * sinX;

        // Save transformed positions
        p.x = x1;
        p.y = y2;
        p.z = z2;

        const totalDepth = z2 + 450;
        if (totalDepth <= 10) continue;

        // Projection mapping
        const scale = focalLength / totalDepth;
        const sx = x1 * scale + width / 2;
        const sy = y2 * scale + height / 2;

        // Math depth transparent cueing (further points are dimmer)
        const alpha = Math.min(1, Math.max(0.12, 1 - (z2 + 350) / 700));

        projected.push({ sx, sy, sz: z2, alpha });
      }

      // Draw constellation network wires
      for (let i = 0; i < projected.length; i++) {
        const p1 = projected[i];
        for (let j = i + 1; j < projected.length; j++) {
          const p2 = projected[j];

          const dx = p1.sx - p2.sx;
          const dy = p1.sy - p2.sy;
          const dist = Math.sqrt(dx * dx + dy * dy);

          if (dist < 125) {
            const lineAlpha = (1 - dist / 125) * 0.14 * Math.min(p1.alpha, p2.alpha);
            ctx.beginPath();
            ctx.moveTo(p1.sx, p1.sy);
            ctx.lineTo(p2.sx, p2.sy);
            ctx.strokeStyle = `rgba(99, 102, 241, ${lineAlpha})`;
            ctx.lineWidth = 0.75;
            ctx.stroke();
          }
        }
      }

      // Draw shiny circular star nodes
      for (let i = 0; i < projected.length; i++) {
        const p = projected[i];
        const radius = Math.max(1, (p.sz + 350) / 160 + 1.2);

        // Core Glowing Star Element
        ctx.beginPath();
        const glow = ctx.createRadialGradient(p.sx, p.sy, 0, p.sx, p.sy, radius * 3);
        glow.addColorStop(0, `rgba(56, 189, 248, ${p.alpha})`);
        glow.addColorStop(0.3, `rgba(99, 102, 241, ${p.alpha * 0.7})`);
        glow.addColorStop(1, 'rgba(99, 102, 241, 0)');
        
        ctx.fillStyle = glow;
        ctx.arc(p.sx, p.sy, radius * 3, 0, Math.PI * 2);
        ctx.fill();

        // Shiny inner core point
        ctx.beginPath();
        ctx.arc(p.sx, p.sy, radius * 0.6, 0, Math.PI * 2);
        ctx.fillStyle = `rgba(255, 255, 255, ${p.alpha * 0.95})`;
        ctx.fill();
      }

      animationFrameId = requestAnimationFrame(render);
    };

    render();

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('resize', handleResize);
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);

    const url = isLogin ? '/api/auth/login' : '/api/auth/register';
    const body = isLogin 
      ? { username, password } 
      : { username, password, nama_lengkap: namaLengkap };

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Terjadi kesalahan pada sistem.');
      }

      if (isLogin) {
        localStorage.setItem('inventory_token', data.token);
        localStorage.setItem('inventory_user', JSON.stringify(data.user));
        onAuthSuccess(data.token, data.user);
      } else {
        setSuccess('Registrasi sukses! Silakan beralih ke halaman Login.');
        setIsLogin(true);
        setPassword('');
        setNamaLengkap('');
      }
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-[#050912] flex flex-col justify-center py-12 px-4 sm:px-6 lg:px-8 font-sans overflow-hidden select-none">
      
      {/* 3D Interactive Canvas */}
      <canvas 
        ref={canvasRef} 
        className="absolute inset-0 w-full h-full object-cover z-0 pointer-events-none opacity-85" 
      />

      {/* Modern High-End Deep Space Radial Ambient Glows */}
      <div className="absolute top-[-20%] left-[-20%] w-[60%] h-[60%] bg-blue-600/10 rounded-full filter blur-[180px] pointer-events-none"></div>
      <div className="absolute bottom-[-20%] right-[-20%] w-[60%] h-[60%] bg-indigo-500/10 rounded-full filter blur-[180px] pointer-events-none"></div>
      <div className="absolute top-[40%] left-[30%] w-[40%] h-[40%] bg-cyan-500/5 rounded-full filter blur-[150px] pointer-events-none"></div>

      <div className="relative z-10 sm:mx-auto sm:w-full sm:max-w-md flex flex-col items-center">
        
        {/* Branding Emblem with Neon Blur Aura */}
        <div className="flex justify-center mb-4">
          <div className="relative group">
            <div className="absolute -inset-1.5 rounded-2xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-500 opacity-75 blur-md group-hover:opacity-100 transition duration-500 animate-pulse"></div>
            <div className="relative bg-[#0d1527] px-6 py-3.5 rounded-2xl border border-white/10 flex items-center justify-center">
              <span className="font-extrabold tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 via-indigo-400 to-cyan-300 font-mono text-3xl uppercase">SI</span>
            </div>
          </div>
        </div>

        <h2 className="text-center text-3xl font-black tracking-tight text-white font-sans bg-clip-text text-transparent bg-gradient-to-r from-white via-indigo-100 to-blue-200">
          Smart Inventory
        </h2>
        <span className="mt-2 text-center text-xs text-slate-400/90 font-medium tracking-wide uppercase px-3 py-1 bg-white/5 border border-white/10 rounded-full backdrop-blur-md">
          v2.1 FIFO & FEFO AI Engine
        </span>
      </div>

      <div className="relative z-10 mt-8 sm:mx-auto sm:w-full sm:max-w-md">
        
        {/* Glassmorphism Luxury Form Card */}
        <div 
          className="bg-slate-900/40 backdrop-blur-2xl border border-white/10 py-8 px-6 sm:px-10 shadow-[0_22px_70px_rgba(0,0,0,0.65)] sm:rounded-3xl relative overflow-hidden group"
          style={{
            boxShadow: '0 24px 74px -10px rgba(0, 0, 0, 0.7), inset 0 1px 1px rgba(255, 255, 255, 0.12)'
          }}
        >
          
          {/* Sliding Pill Tab Navigation with Glow effect */}
          <div className="relative flex p-1 bg-slate-950/65 rounded-2xl border border-white/5 mb-6">
            <div 
              className="absolute top-1 bottom-1 left-1 rounded-xl bg-gradient-to-r from-blue-600 via-indigo-600 to-cyan-600 transition-all duration-300 ease-out shadow-lg"
              style={{
                width: 'calc(50% - 4px)',
                transform: isLogin ? 'translateX(0)' : 'translateX(100%)'
              }}
            />
            <button 
              id="tab-login"
              type="button"
              onClick={() => { setIsLogin(true); setError(''); setSuccess(''); }}
              className={`relative z-10 w-1/2 py-3 text-center font-bold text-xs uppercase tracking-wider transition-colors duration-250 ${
                isLogin ? 'text-white' : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              Masuk (Login)
            </button>
            <button 
              id="tab-register"
              type="button"
              onClick={() => { setIsLogin(false); setError(''); setSuccess(''); }}
              className={`relative z-10 w-1/2 py-3 text-center font-bold text-xs uppercase tracking-wider transition-colors duration-250 ${
                !isLogin ? 'text-white' : 'text-slate-400 hover:text-slate-300'
              }`}
            >
              Daftar Baru
            </button>
          </div>

          {/* Translucent Premium Alerts */}
          {error && (
            <div 
              id="alert-error" 
              className="mb-5 bg-rose-950/40 border border-rose-500/25 p-3.5 flex gap-3 rounded-2xl text-rose-200 animate-fadeIn"
            >
              <AlertCircle className="h-5 w-5 text-rose-400 shrink-0 mt-0.5" />
              <p className="text-xs font-medium leading-relaxed">{error}</p>
            </div>
          )}

          {success && (
            <div 
              id="alert-success" 
              className="mb-5 bg-emerald-950/40 border border-emerald-500/25 p-3.5 flex gap-3 rounded-2xl text-emerald-200 animate-fadeIn"
            >
              <CheckCircle className="h-5 w-5 text-emerald-400 shrink-0 mt-0.5" />
              <p className="text-xs font-medium leading-relaxed">{success}</p>
            </div>
          )}

          <form className="space-y-5" onSubmit={handleSubmit}>
            
            {/* Dynamic Full Name field */}
            {!isLogin && (
              <div className="space-y-1.5 animate-fadeIn">
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider" htmlFor="nama_lengkap">
                  Nama Lengkap Admin
                </label>
                <div className="relative rounded-xl shadow-inner group">
                  <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                    <UserCheck className="h-4 w-4" />
                  </span>
                  <input
                    id="nama_lengkap"
                    type="text"
                    required
                    placeholder="Budi Santoso"
                    value={namaLengkap}
                    onChange={(e) => setNamaLengkap(e.target.value)}
                    className="w-full pl-10 pr-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/35 focus:border-blue-400 text-white transition placeholder:text-slate-600 font-sans text-sm focus:shadow-[0_0_15px_rgba(59,130,246,0.3)]"
                  />
                </div>
              </div>
            )}

            {/* Username Field */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider" htmlFor="username">
                Username Gudang
              </label>
              <div className="relative rounded-xl shadow-inner">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <User className="h-4 w-4" />
                </span>
                <input
                  id="username"
                  type="text"
                  required
                  placeholder="admin"
                  value={username}
                  onChange={(e) => setUsername(e.target.value.toLowerCase().replace(/\s/g, ''))}
                  className="w-full pl-10 pr-4 py-3 bg-slate-950/60 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/35 focus:border-blue-400 text-white transition placeholder:text-slate-600 font-sans text-sm focus:shadow-[0_0_15px_rgba(59,130,246,0.3)]"
                />
              </div>
            </div>

            {/* Password Field with Visual Toggle eye icon */}
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-slate-400 uppercase tracking-wider" htmlFor="password">
                Password
              </label>
              <div className="relative rounded-xl shadow-inner">
                <span className="absolute inset-y-0 left-0 pl-3.5 flex items-center text-slate-500">
                  <Lock className="h-4 w-4" />
                </span>
                <input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-10 py-3 bg-slate-950/60 border border-white/10 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-500/35 focus:border-blue-400 text-white transition placeholder:text-slate-600 font-sans text-sm focus:shadow-[0_0_15px_rgba(59,130,246,0.3)] animate-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-500 hover:text-slate-300 transition"
                >
                  {showPassword ? (
                    <EyeOff className="h-4.5 w-4.5" />
                  ) : (
                    <Eye className="h-4.5 w-4.5" />
                  )}
                </button>
              </div>
            </div>

            {/* Premium Gradient Submission Button inside Card */}
            <button
              id="btn-auth-submit"
              type="submit"
              disabled={loading}
              className="w-full mt-3 flex justify-center items-center gap-2 py-3 px-4 rounded-xl text-sm font-extrabold text-white bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 hover:from-blue-500 hover:via-indigo-500 hover:to-indigo-600 active:scale-[0.98] transition-all transform duration-150 select-none cursor-pointer focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-slate-950 focus:ring-blue-500 hover:shadow-[0_0_22px_rgba(79,70,229,0.55)] shadow-lg"
            >
              {loading ? (
                <div id="loader" className="h-4.5 w-4.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
              ) : isLogin ? (
                <>
                  <LogIn className="h-4.5 w-4.5" /> Masuk Gudang
                </>
              ) : (
                <>
                  <UserPlus className="h-4.5 w-4.5" /> Daftarkan Akun
                </>
              )}
            </button>
          </form>

          {/* Quick Demo Info banner using high quality modern details */}
          <div className="mt-6 bg-indigo-950/30 rounded-2xl p-4 border border-indigo-500/10 flex gap-3 items-start backdrop-blur-md">
            <Info className="h-5 w-5 text-indigo-400 shrink-0 mt-0.5 animate-pulse" />
            <div className="text-xs text-slate-350 leading-relaxed font-sans">
              <strong className="text-white font-bold text-xs">Simulasi Akses Cepat:</strong>
              <div className="mt-1 flex flex-wrap gap-x-2 text-slate-400 font-medium">
                <span>User: <code className="bg-slate-950/80 px-1.5 py-0.5 rounded text-cyan-400 font-mono text-[11px] font-bold">admin</code></span>
                <span>•</span>
                <span>Pass: <code className="bg-slate-950/80 px-1.5 py-0.5 rounded text-cyan-400 font-mono text-[11px] font-bold">admin123</code></span>
              </div>
            </div>
          </div>

        </div>
      </div>

      <div className="relative z-10 text-center mt-8 text-[11px] text-slate-500 font-medium font-sans">
        Smart Warehouse System • Secured with JWT Access & Audit Logs
      </div>
    </div>
  );
}
