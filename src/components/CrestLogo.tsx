import React from "react";
import { Shield, Star } from "lucide-react";

interface CrestLogoProps {
  size?: "sm" | "md" | "lg";
}

export default function CrestLogo({ size = "md" }: CrestLogoProps) {
  const sizeClasses = {
    sm: {
      container: "w-12 h-12",
      shield: "w-6 h-6",
      star: "w-2.5 h-2.5",
      text: "text-[10px]",
      subtext: "text-[7px]"
    },
    md: {
      container: "w-20 h-20",
      shield: "w-10 h-10",
      star: "w-4 h-4",
      text: "text-xs",
      subtext: "text-[9px]"
    },
    lg: {
      container: "w-28 h-28",
      shield: "w-14 h-14",
      star: "w-5 h-5",
      text: "text-sm",
      subtext: "text-xs"
    }
  }[size];

  return (
    <div className="flex flex-col items-center justify-center text-center">
      {/* Outer Emblem Frame - Clean, elegant circular crest */}
      <div className={`relative flex items-center justify-center rounded-full bg-navy-light border border-gold/40 shadow-xl ${sizeClasses.container}`}>
        {/* Inner subtle decorative ring */}
        <div className="absolute inset-1 rounded-full border border-gold/10"></div>
        
        {/* Shield at Center */}
        <div className="relative z-10 flex items-center justify-center rounded-lg bg-navy p-1.5 border border-gold/30">
          <Shield className={`${sizeClasses.shield} text-gold`} />
          <div className="absolute inset-0 flex items-center justify-center">
            <Star className={`${sizeClasses.star} text-gold fill-gold`} />
          </div>
        </div>

        {/* Somaliland National Colored Badges (Subtle, clean, elegant) */}
        <div className="absolute top-1.5 left-1.5 w-1.5 h-1.5 rounded-full bg-[#009246]" title="Green"></div>
        <div className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-white" title="White"></div>
        <div className="absolute bottom-1.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-[#C1272D]" title="Red"></div>
      </div>

      <div className="mt-3">
        <h1 className="font-mono tracking-widest text-gold font-bold uppercase text-[11px] select-none">
          SLNA COMMAND
        </h1>
        <p className="font-sans text-[9px] tracking-wider text-muted uppercase mt-0.5">
          Somaliland National Armed Forces
        </p>
      </div>
    </div>
  );
}

