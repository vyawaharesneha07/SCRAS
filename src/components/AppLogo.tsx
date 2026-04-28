import React from 'react';
import { cn } from '../lib/utils';
import { Brain } from 'lucide-react';

interface AppLogoProps {
  className?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

export const AppLogo: React.FC<AppLogoProps> = ({ className, size = 'md' }) => {
  const sizeClasses = {
    sm: 'w-8 h-8 p-1.5',
    md: 'w-12 h-12 p-2.5',
    lg: 'w-16 h-16 p-3.5',
    xl: 'w-32 h-32 p-6'
  };

  const iconSizes = {
    sm: 'w-4 h-4',
    md: 'w-6 h-6',
    lg: 'w-8 h-8',
    xl: 'w-16 h-16'
  };

  return (
    <div className={cn(
      "relative rounded-2xl overflow-hidden flex items-center justify-center border transition-all duration-500",
      "bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700",
      "border-white/20 shadow-[0_8px_30px_rgb(0,0,0,0.12)]",
      "hover:shadow-[0_20px_50px_rgba(8,_112,_184,_0.7)] hover:scale-105",
      sizeClasses[size],
      className
    )}>
      {/* Glossy overlay */}
      <div className="absolute inset-0 bg-gradient-to-tr from-white/10 to-transparent pointer-events-none" />
      
      {/* Decorative pulse element */}
      <div className="absolute inset-0 bg-blue-400/20 animate-pulse rounded-full blur-2xl scale-75" />

      <Brain className={cn(iconSizes[size], "text-white relative z-10 drop-shadow-lg")} />
    </div>
  );
};
