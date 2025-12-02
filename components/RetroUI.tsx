import React, { useState, useEffect, useRef } from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger';
  label: string;
  icon?: React.ReactNode;
}

export const RetroButton: React.FC<ButtonProps> = ({ variant = 'primary', label, icon, className, ...props }) => {
  const baseStyles = "relative font-vt323 text-xl uppercase tracking-wider px-6 py-3 rounded-lg border-2 transition-all duration-200 transform hover:-translate-y-1 hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed group overflow-hidden";
  
  const variants = {
    primary: "bg-gradient-to-br from-theater-red to-gold text-black-velvet border-gold hover:shadow-[0_0_20px_rgba(231,197,122,0.6)]",
    secondary: "bg-black-velvet text-gold border-gold hover:bg-gold hover:text-black-velvet hover:shadow-[0_0_15px_rgba(86,255,198,0.4)]",
    danger: "bg-maroon text-theater-red border-theater-red hover:bg-theater-red hover:text-black-velvet",
  };

  return (
    <button className={`${baseStyles} ${variants[variant]} ${className || ''}`} {...props}>
       {/* Shine effect */}
      <div className="absolute top-0 -left-[100%] w-full h-full bg-gradient-to-r from-transparent via-white/30 to-transparent skew-x-12 group-hover:animate-[shine_1s_infinite] pointer-events-none" />
      
      <div className="flex items-center justify-center gap-3 relative z-10">
        {icon}
        <span>{label}</span>
      </div>
    </button>
  );
};

export const FilmToggle: React.FC<{ checked: boolean; onChange: () => void; label: string }> = ({ checked, onChange, label }) => {
  return (
    <div className="flex items-center gap-3 cursor-pointer group" onClick={onChange}>
      <div className="relative w-14 h-7 bg-black-velvet border-2 border-gold rounded-full transition-colors">
        <div className={`absolute top-0.5 left-0.5 w-5 h-5 bg-gold rounded-full transition-transform duration-300 shadow-md ${checked ? 'translate-x-7 bg-emerald' : 'translate-x-0'}`}>
           {/* Screw head detail */}
           <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2 h-0.5 bg-black-velvet/50 rotate-45"></div>
        </div>
      </div>
      <span className="font-vt323 text-xl text-gold group-hover:text-emerald transition-colors select-none">{label}</span>
    </div>
  );
};

export const RotaryKnob: React.FC<{ value: number; onChange: (val: number) => void; label: string }> = ({ value, onChange, label }) => {
  const [isDragging, setIsDragging] = useState(false);
  const startY = useRef(0);
  const startValue = useRef(0);

  const handleMouseDown = (e: React.MouseEvent) => {
    setIsDragging(true);
    startY.current = e.clientY;
    startValue.current = value;
    document.body.style.cursor = 'ns-resize';
  };

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!isDragging) return;
      const deltaY = startY.current - e.clientY;
      const newValue = Math.min(100, Math.max(0, startValue.current + deltaY));
      onChange(newValue);
    };

    const handleMouseUp = () => {
      setIsDragging(false);
      document.body.style.cursor = 'default';
    };

    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, onChange]);

  // Rotation from -135deg (0%) to 135deg (100%)
  const rotation = (value / 100) * 270 - 135;

  return (
    <div className="flex flex-col items-center gap-2">
      <div 
        className="relative w-16 h-16 rounded-full bg-gradient-to-b from-[#2a2a2a] to-black-velvet border-2 border-gold/50 shadow-lg cursor-ns-resize group"
        onMouseDown={handleMouseDown}
      >
        {/* Notches */}
        {[...Array(8)].map((_, i) => (
          <div 
            key={i} 
            className="absolute top-0 left-1/2 w-0.5 h-2 bg-gold/30 -translate-x-1/2 origin-bottom"
            style={{ transform: `translateX(-50%) rotate(${i * 45}deg) translateY(2px)` }} 
          />
        ))}
        
        {/* The Knob */}
        <div 
          className="absolute inset-2 rounded-full bg-gradient-to-br from-[#444] to-[#111] shadow-inner transform transition-transform duration-75"
          style={{ transform: `rotate(${rotation}deg)` }}
        >
          {/* Indicator */}
          <div className="absolute top-1 left-1/2 -translate-x-1/2 w-1.5 h-4 bg-gold rounded-full shadow-[0_0_5px_rgba(231,197,122,0.8)]" />
        </div>
      </div>
      <span className="font-vt323 text-gold text-sm uppercase tracking-widest">{label}</span>
    </div>
  );
};

export const GenreButton: React.FC<{ name: string; selected: boolean; onClick: () => void; disabled: boolean }> = ({ name, selected, onClick, disabled }) => {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`
        relative h-12 px-4 border-2 rounded-md font-bebas text-lg tracking-wider transition-all duration-300
        disabled:opacity-50 disabled:cursor-not-allowed
        ${selected 
          ? 'bg-theater-red border-gold text-white shadow-[0_0_15px_rgba(214,42,80,0.6)] scale-105 z-10' 
          : 'bg-black-velvet border-gold/30 text-gold/60 hover:border-gold hover:text-gold hover:scale-105'
        }
      `}
    >
      {/* Film holes deco */}
      <div className="absolute top-1 bottom-1 left-1 w-1 border-l-2 border-dotted border-white/20" />
      <div className="absolute top-1 bottom-1 right-1 w-1 border-r-2 border-dotted border-white/20" />
      <span className="relative z-10">{name}</span>
    </button>
  );
};
