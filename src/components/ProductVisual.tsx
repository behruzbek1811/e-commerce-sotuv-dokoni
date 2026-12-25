import React, { useState } from 'react';
import type { Category } from '../shared/types.ts';

interface ProductVisualProps {
  src?: string;
  alt: string;
  visualType: Category['visualType'];
  brand?: string;
  className?: string;
}

/**
 * Resilient hardware photography & architectural vector studio stage.
 * Uses generated 8k photography when available and seamless titanium/obsidian
 * hardware schematics on Pearl White pedestals for secondary catalog categories.
 */
export const ProductVisual: React.FC<ProductVisualProps> = ({
  src,
  alt,
  visualType,
  brand,
  className = '',
}) => {
  const [imgFailed, setImgFailed] = useState(false);

  if (src && !imgFailed) {
    return (
      <div
        className={`relative w-full h-full overflow-hidden bg-[#ECECE8] ${className}`}
      >
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.03]"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full flex items-center justify-center overflow-hidden bg-gradient-to-b from-[#F4F4F0] to-[#E6E7E3] ${className}`}
      aria-label={alt}
    >
      {/* Subtle architectural plinth shadow */}
      <div className="absolute bottom-[14%] w-3/5 h-3 rounded-full bg-[#101114]/10 blur-md" />
      <HardwareStudioSvg type={visualType} />
      {brand && (
        <span className="absolute bottom-3 left-4 font-mono text-[10px] tracking-[0.16em] text-[#555961]/70 uppercase">
          {brand}
        </span>
      )}
    </div>
  );
};

function HardwareStudioSvg({ type }: { type: Category['visualType'] }) {
  switch (type) {
    case 'tablets':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-md" aria-hidden="true">
          <defs>
            <linearGradient id="tabFrame" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#2A2D34" />
              <stop offset="100%" stopColor="#101114" />
            </linearGradient>
            <linearGradient id="tabScreen" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor="#22252C" />
              <stop offset="50%" stopColor="#13151A" />
              <stop offset="100%" stopColor="#2B303A" />
            </linearGradient>
          </defs>
          <rect x="34" y="24" width="172" height="122" rx="10" fill="url(#tabFrame)" stroke="#B9C0CA" strokeWidth="1.5" />
          <rect x="42" y="32" width="156" height="106" rx="5" fill="url(#tabScreen)" />
          <path d="M42 110 C90 82, 150 94, 198 58 L198 138 L42 138 Z" fill="#B9C0CA" fillOpacity="0.14" />
          <line x1="68" y1="154" x2="172" y2="154" stroke="#B9C0CA" strokeWidth="3.5" strokeLinecap="round" />
        </svg>
      );
    case 'tv-monitors':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-md" aria-hidden="true">
          <rect x="26" y="22" width="188" height="112" rx="5" fill="#101114" stroke="#B9C0CA" strokeWidth="1.5" />
          <rect x="31" y="27" width="178" height="102" rx="2" fill="#181B21" />
          <path d="M31 129 L118 52 L209 98 L209 129 Z" fill="#B9C0CA" fillOpacity="0.16" />
          <rect x="108" y="134" width="24" height="22" fill="#B9C0CA" />
          <rect x="86" y="155" width="68" height="4" rx="2" fill="#9DA5B0" />
        </svg>
      );
    case 'gaming':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-md" aria-hidden="true">
          <rect x="78" y="20" width="84" height="132" rx="10" fill="#101114" />
          <path d="M74 22 C82 22 86 30 86 44 L86 150 L68 150 C68 100 66 56 74 22 Z" fill="#F5F5F2" stroke="#B9C0CA" strokeWidth="1.2" />
          <path d="M166 22 C158 22 154 30 154 44 L154 150 L172 150 C172 100 174 56 166 22 Z" fill="#F5F5F2" stroke="#B9C0CA" strokeWidth="1.2" />
          <line x1="94" y1="68" x2="146" y2="68" stroke="#B9C0CA" strokeWidth="1.5" strokeOpacity="0.6" />
          <line x1="94" y1="78" x2="146" y2="78" stroke="#B9C0CA" strokeWidth="1.5" strokeOpacity="0.6" />
          <line x1="94" y1="88" x2="146" y2="88" stroke="#B9C0CA" strokeWidth="1.5" strokeOpacity="0.6" />
          <rect x="64" y="150" width="112" height="5" rx="2.5" fill="#23262D" />
        </svg>
      );
    case 'accessories':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-md" aria-hidden="true">
          <rect x="44" y="46" width="152" height="90" rx="14" fill="#B9C0CA" stroke="#8F97A3" strokeWidth="1.5" />
          <rect x="52" y="54" width="76" height="74" rx="8" fill="#101114" />
          <text x="64" y="88" fill="#F5F5F2" fontSize="16" fontFamily="monospace" fontWeight="600">250W</text>
          <text x="64" y="106" fill="#B9C0CA" fontSize="9" fontFamily="monospace">GaN PD 3.1</text>
          <rect x="142" y="66" width="38" height="10" rx="5" fill="#101114" />
          <rect x="142" y="86" width="38" height="10" rx="5" fill="#101114" />
          <rect x="142" y="106" width="38" height="10" rx="5" fill="#101114" />
        </svg>
      );
    case 'smart-home':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-md" aria-hidden="true">
          <rect x="66" y="32" width="108" height="118" rx="44" fill="#181A1F" stroke="#B9C0CA" strokeWidth="1.5" />
          <rect x="78" y="44" width="84" height="94" rx="34" fill="#23262E" />
          <circle cx="120" cy="91" r="24" fill="none" stroke="#B9C0CA" strokeWidth="1.5" strokeDasharray="3 4" />
          <circle cx="120" cy="91" r="8" fill="#B9C0CA" />
        </svg>
      );
    case 'appliances':
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-md" aria-hidden="true">
          <ellipse cx="120" cy="146" rx="52" ry="12" fill="#B9C0CA" />
          <path d="M78 144 L94 42 C96 32 144 32 146 42 L162 144 Z" fill="#181A1F" stroke="#B9C0CA" strokeWidth="1.5" />
          <ellipse cx="120" cy="42" rx="26" ry="8" fill="#B9C0CA" />
          <line x1="98" y1="74" x2="142" y2="74" stroke="#B9C0CA" strokeWidth="1.2" strokeOpacity="0.45" />
          <line x1="94" y1="92" x2="146" y2="92" stroke="#B9C0CA" strokeWidth="1.2" strokeOpacity="0.45" />
          <line x1="90" y1="110" x2="150" y2="110" stroke="#B9C0CA" strokeWidth="1.2" strokeOpacity="0.45" />
        </svg>
      );
    default:
      return (
        <svg viewBox="0 0 240 180" className="w-4/5 h-4/5 drop-shadow-md" aria-hidden="true">
          <rect x="52" y="34" width="136" height="112" rx="14" fill="#101114" stroke="#B9C0CA" strokeWidth="1.5" />
          <circle cx="120" cy="90" r="26" fill="none" stroke="#B9C0CA" strokeWidth="1.5" />
        </svg>
      );
  }
}
