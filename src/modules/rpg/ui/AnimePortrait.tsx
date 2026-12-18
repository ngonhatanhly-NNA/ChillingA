import React from 'react';

export type CharacterId = 'mc_tadu' | 'trieu';
export type Emotion = 'neutral' | 'serious' | 'smile' | 'blush';

interface AnimePortraitProps {
  character: CharacterId;
  emotion?: Emotion;
  className?: string;
}

export const AnimePortrait: React.FC<AnimePortraitProps> = ({
  character,
  emotion = 'neutral',
  className = 'w-64 h-80',
}) => {
  if (character === 'mc_tadu') {
    return (
      <svg viewBox="0 0 320 400" className={className} fill="none">
        <defs>
          <linearGradient id="tdHair" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E293B" />
            <stop offset="60%" stopColor="#0F172A" />
            <stop offset="100%" stopColor="#334155" />
          </linearGradient>
          <linearGradient id="tdSkin" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#FCEEE6" />
            <stop offset="100%" stopColor="#EED6C8" />
          </linearGradient>
          <linearGradient id="tdCoat" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#1E2430" />
            <stop offset="100%" stopColor="#0D1117" />
          </linearGradient>
        </defs>

        {/* Back hair (slender messy nape) */}
        <path
          d="M92 150 C70 210, 74 260, 96 292 L114 252 L116 300 L142 260 L180 262 L206 298 L210 250 L228 286 C246 250, 248 205, 228 148 Z"
          fill="#0B111C"
          stroke="#05080F"
          strokeWidth="2.5"
        />

        {/* Shoulders & Dark Techwear Coat */}
        <path
          d="M36 400 L54 316 C72 288, 108 274, 134 268 L186 268 C212 274, 248 288, 266 316 L284 400 Z"
          fill="url(#tdCoat)"
          stroke="#05080F"
          strokeWidth="3"
        />
        {/* Inner Turtleneck */}
        <path d="M126 264 L194 264 L188 338 L132 338 Z" fill="#D8E0EA" stroke="#1E293B" strokeWidth="2.5" />
        {/* Cyan Tech Collar Glow */}
        <path d="M114 276 L160 318 L206 276" stroke="#38BDF8" strokeWidth="3.5" strokeLinecap="round" />

        {/* Neck */}
        <path d="M140 220 L140 274 C150 282, 170 282, 180 274 L180 220 Z" fill="url(#tdSkin)" />
        <path d="M140 220 L180 220 L180 246 C164 256, 152 254, 140 244 Z" fill="#DFC0B0" opacity="0.65" />

        {/* Face (sharp anime jawline) */}
        <path
          d="M112 132 C110 176, 118 208, 136 226 C148 238, 172 238, 184 226 C202 208, 210 176, 208 132 C206 94, 114 94, 112 132 Z"
          fill="url(#tdSkin)"
          stroke="#3B2B2B"
          strokeWidth="2.4"
        />

        {/* Ears + Silver Earring */}
        <path d="M110 162 C98 164, 98 188, 112 192" fill="#F2DFD3" stroke="#3B2B2B" strokeWidth="2" />
        <circle cx="104" cy="194" r="3" fill="#CBD5E1" stroke="#334155" strokeWidth="1" />
        <path d="M210 162 C222 164, 222 188, 208 192" fill="#F2DFD3" stroke="#3B2B2B" strokeWidth="2" />

        {/* Blush */}
        {emotion === 'blush' && (
          <g opacity="0.55">
            <ellipse cx="132" cy="190" rx="13" ry="6" fill="#FB7185" />
            <ellipse cx="188" cy="190" rx="13" ry="6" fill="#FB7185" />
            <path d="M124 188 L128 192 M132 187 L136 191 M184 187 L188 191 M192 188 L196 192" stroke="#E11D48" strokeWidth="1.4" />
          </g>
        )}

        {/* Sharp Lazy Eyes */}
        <g>
          {/* Left Eye */}
          <path d="M124 168 Q138 160 150 169" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M126 172 Q138 180 148 172" stroke="#334155" strokeWidth="1.5" />
          <ellipse cx="138" cy="172" rx="6.5" ry="6" fill="#475569" />
          <circle cx="138" cy="172" r="3.2" fill="#0F172A" />
          <circle cx="140.5" cy="169.5" r="2" fill="#E0F2FE" />
          {/* Right Eye */}
          <path d="M170 169 Q182 160 196 168" stroke="#0F172A" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M172 172 Q182 180 194 172" stroke="#334155" strokeWidth="1.5" />
          <ellipse cx="182" cy="172" rx="6.5" ry="6" fill="#475569" />
          <circle cx="182" cy="172" r="3.2" fill="#0F172A" />
          <circle cx="184.5" cy="169.5" r="2" fill="#E0F2FE" />
        </g>

        {/* Brows */}
        <path
          d={emotion === 'serious' ? 'M122 154 L149 160 M171 160 L198 154' : 'M122 156 Q136 151 149 156 M171 156 Q184 151 198 156'}
          stroke="#1E293B"
          strokeWidth="2.6"
          strokeLinecap="round"
        />

        {/* Nose */}
        <path d="M160 176 L158 194 L163 196" stroke="#BFA090" strokeWidth="1.8" strokeLinecap="round" fill="none" />

        {/* Mouth */}
        <path
          d={
            emotion === 'smile'
              ? 'M149 208 Q160 216 172 206'
              : emotion === 'blush'
              ? 'M152 210 Q160 207 167 211'
              : 'M150 210 L170 208'
          }
          stroke="#7A5454"
          strokeWidth="2.2"
          strokeLinecap="round"
          fill="none"
        />

        {/* Front Layered Hair Bangs */}
        <path
          d="M94 148 C96 92, 134 62, 162 62 C196 62, 224 94, 226 146 L212 162 L202 126 L192 164 L178 122 L166 158 L152 118 L138 166 L128 128 L112 166 L104 134 Z"
          fill="url(#tdHair)"
          stroke="#05080F"
          strokeWidth="2.6"
          strokeLinejoin="round"
        />
        {/* Anime Hair Specular Highlight */}
        <path d="M124 108 Q160 96 196 110" stroke="#64748B" strokeWidth="4" strokeLinecap="round" opacity="0.45" />
      </svg>
    );
  }

  // Đồng hành — Vibe Hạ Triều (Warm Amber & Cream Jacket)
  return (
    <svg viewBox="0 0 320 400" className={className} fill="none">
      <defs>
        <linearGradient id="htHair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#6D3B2A" />
          <stop offset="60%" stopColor="#462218" />
          <stop offset="100%" stopColor="#B87344" />
        </linearGradient>
        <linearGradient id="htSkin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCE7D9" />
          <stop offset="100%" stopColor="#E6C3AE" />
        </linearGradient>
        <linearGradient id="htJacket" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#F5F2EB" />
          <stop offset="100%" stopColor="#CFC7B8" />
        </linearGradient>
      </defs>

      {/* Back Hair */}
      <path
        d="M84 148 C64 198, 72 248, 92 276 L112 242 L208 242 L228 276 C248 248, 256 198, 236 148 Z"
        fill="#3A1B13"
        stroke="#1C0C08"
        strokeWidth="2.5"
      />

      {/* Broader Shoulders & Cream Tactical Bomber */}
      <path
        d="M28 400 L48 308 C68 278, 108 264, 134 260 L186 260 C212 264, 252 278, 272 308 L292 400 Z"
        fill="url(#htJacket)"
        stroke="#2C241E"
        strokeWidth="3"
      />
      {/* Dark Inner Shirt & Cross Strap */}
      <path d="M126 258 L194 258 L188 340 L132 340 Z" fill="#1F242D" stroke="#0F172A" strokeWidth="2.5" />
      <path d="M98 286 L212 374" stroke="#F59E0B" strokeWidth="10" opacity="0.9" />
      <path d="M106 278 L160 322 L214 278" stroke="#374151" strokeWidth="4" />

      {/* Neck */}
      <path d="M138 220 L138 272 C150 280, 170 280, 182 272 L182 220 Z" fill="url(#htSkin)" />
      <path d="M138 220 L182 220 L182 244 C164 256, 152 254, 138 244 Z" fill="#D5AE97" opacity="0.65" />

      {/* Face */}
      <path
        d="M110 130 C108 176, 118 208, 136 226 C148 238, 172 238, 184 226 C202 208, 212 176, 210 130 C208 92, 112 92, 110 130 Z"
        fill="url(#htSkin)"
        stroke="#4A2E26"
        strokeWidth="2.4"
      />

      {/* Blush */}
      {emotion === 'blush' && (
        <g opacity="0.6">
          <ellipse cx="130" cy="190" rx="14" ry="6.5" fill="#FB7185" />
          <ellipse cx="190" cy="190" rx="14" ry="6.5" fill="#FB7185" />
        </g>
      )}

      {/* Bright Amber Eyes */}
      <g>
        <path d="M122 166 Q138 156 150 166" stroke="#2D1610" strokeWidth="3.2" strokeLinecap="round" />
        <ellipse cx="138" cy="171" rx="7" ry="7.2" fill="#D97706" />
        <circle cx="138" cy="172" r="3.4" fill="#451A03" />
        <circle cx="141" cy="168.5" r="2.2" fill="#FEF3C7" />

        <path d="M170 166 Q182 156 198 166" stroke="#2D1610" strokeWidth="3.2" strokeLinecap="round" />
        <ellipse cx="182" cy="171" rx="7" ry="7.2" fill="#D97706" />
        <circle cx="182" cy="172" r="3.4" fill="#451A03" />
        <circle cx="185" cy="168.5" r="2.2" fill="#FEF3C7" />
      </g>

      {/* Brows */}
      <path
        d={emotion === 'serious' ? 'M122 150 L149 158 M171 158 L198 150' : 'M122 152 Q136 146 150 152 M170 152 Q184 146 198 152'}
        stroke="#3A1B13"
        strokeWidth="2.8"
        strokeLinecap="round"
      />

      {/* Nose */}
      <path d="M160 175 L158 194 L163 196" stroke="#B88E76" strokeWidth="1.8" strokeLinecap="round" fill="none" />

      {/* Confident Smile / Expression */}
      <path
        d={
          emotion === 'serious'
            ? 'M150 210 L170 209'
            : emotion === 'blush'
            ? 'M150 209 Q160 215 170 208'
            : 'M146 206 Q160 220 176 205'
        }
        stroke="#7C443B"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />

      {/* Layered Spiky-Bouncy Hair */}
      <path
        d="M88 148 C88 86, 128 54, 162 54 C198 54, 234 86, 234 148 L218 164 L208 120 L194 162 L180 112 L166 154 L152 110 L138 160 L124 120 L108 164 Z"
        fill="url(#htHair)"
        stroke="#1C0C08"
        strokeWidth="2.6"
        strokeLinejoin="round"
      />
      {/* Warm Hair Highlight */}
      <path d="M118 106 Q160 90 202 108" stroke="#F59E0B" strokeWidth="4.5" strokeLinecap="round" opacity="0.4" />
    </svg>
  );
};
