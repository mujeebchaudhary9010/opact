export function NavigatorCharacter({
  className = 'w-full max-w-lg h-auto',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 520 400"
      className={className}
      role="img"
      aria-label="Career navigator professional illustration"
    >
      <title>Career Navigator</title>
      <defs>
        <linearGradient id="navSceneBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="50%" stopColor="#ECFDF5" />
          <stop offset="100%" stopColor="#EFF6FF" />
        </linearGradient>
        <linearGradient id="navBlazer" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#0F5132" />
          <stop offset="100%" stopColor="#0D9488" />
        </linearGradient>
        <linearGradient id="navSkin" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FCD3A8" />
          <stop offset="100%" stopColor="#F3AF78" />
        </linearGradient>
        <linearGradient id="navHair" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#1E293B" />
          <stop offset="100%" stopColor="#334155" />
        </linearGradient>
        <filter id="cardDrop" x="-15%" y="-15%" width="130%" height="135%">
          <feDropShadow
            dx="0"
            dy="8"
            stdDeviation="10"
            floodColor="#0F172A"
            floodOpacity="0.08"
          />
        </filter>
      </defs>

      {/* Atmospheric backdrop */}
      <rect
        x="14"
        y="14"
        width="492"
        height="372"
        rx="34"
        fill="url(#navSceneBg)"
      />
      <circle cx="410" cy="96" r="56" fill="#4F46E5" fillOpacity="0.08" />
      <circle cx="96" cy="306" r="64" fill="#10B981" fillOpacity="0.1" />
      <path
        d="M52 332 Q160 278 264 318 T468 286"
        fill="none"
        stroke="#CBD5E1"
        strokeWidth="2"
        strokeDasharray="6 6"
      />

      {/* Subtle architectural grid rings */}
      <circle
        cx="260"
        cy="206"
        r="142"
        fill="none"
        stroke="#C7D2FE"
        strokeWidth="1.5"
        strokeDasharray="8 6"
        className="animate-spin-slow"
      />

      {/* Floor shadow */}
      <ellipse
        cx="260"
        cy="350"
        rx="108"
        ry="15"
        fill="#0F172A"
        fillOpacity="0.09"
      />

      {/* Detailed Desk & Laptop on Right */}
      <rect
        x="292"
        y="294"
        width="134"
        height="54"
        rx="10"
        fill="#FFFFFF"
        stroke="#E2E8F0"
        strokeWidth="1.5"
      />
      <path d="M318 294 L334 252 L396 252 L380 294 Z" fill="#1E293B" />
      <path
        d="M324 288 L337 256 L390 256 L377 288 Z"
        fill="#3B82F6"
        fillOpacity="0.22"
      />
      <rect x="336" y="264" width="38" height="4" rx="2" fill="#93C5FD" />
      <rect x="332" y="273" width="28" height="4" rx="2" fill="#34D399" />

      {/* Left Arm + Realistic Brass Compass */}
      <path
        d="M210 232 C178 242 154 226 144 198"
        fill="none"
        stroke="#0F5132"
        strokeWidth="24"
        strokeLinecap="round"
      />
      <circle cx="141" cy="192" r="11" fill="url(#navSkin)" />
      <g className="animate-float-gentle">
        <circle
          cx="122"
          cy="176"
          r="28"
          fill="#FEF3C7"
          stroke="#D97706"
          strokeWidth="3.5"
          filter="url(#cardDrop)"
        />
        <circle
          cx="122"
          cy="176"
          r="21"
          fill="#FFFFFF"
          stroke="#E2E8F0"
          strokeWidth="1.5"
        />
        <polygon points="122,158 128,176 122,194 116,176" fill="#E11D48" />
        <polygon points="122,176 128,176 122,194" fill="#1E293B" />
        <circle cx="122" cy="176" r="3.5" fill="#F59E0B" />
      </g>

      {/* Character Torso, Blazer Lapels, Shirt & Tie/Collar */}
      <path
        d="M190 344 C190 254 212 222 260 222 C308 222 330 254 330 344 Z"
        fill="url(#navBlazer)"
      />
      {/* Crisp white inner shirt + lapels */}
      <polygon points="244,224 276,224 260,290" fill="#FFFFFF" />
      <path d="M242 224 L230 258 L252 282 L259 266" fill="#0B3D26" />
      <path d="M278 224 L290 258 L268 282 L261 266" fill="#0B3D26" />
      <polygon
        points="256,232 264,232 267,274 260,285 253,274"
        fill="#4F46E5"
      />

      {/* Right Arm resting gracefully toward laptop */}
      <path
        d="M312 238 C340 254 352 278 344 294"
        fill="none"
        stroke="#0D9488"
        strokeWidth="22"
        strokeLinecap="round"
      />
      <circle cx="342" cy="295" r="10" fill="url(#navSkin)" />

      {/* Neck, Shadow & Realistic Head */}
      <rect
        x="247"
        y="186"
        width="26"
        height="40"
        rx="12"
        fill="url(#navSkin)"
      />
      <path
        d="M247 200 Q260 212 273 200 L273 208 Q260 218 247 208 Z"
        fill="#D98A54"
        fillOpacity="0.45"
      />

      {/* Ears */}
      <circle cx="218" cy="156" r="8" fill="#F3AF78" />
      <circle cx="302" cy="156" r="8" fill="#F3AF78" />

      {/* Face oval */}
      <ellipse cx="260" cy="152" rx="40" ry="44" fill="url(#navSkin)" />

      {/* Realistic Hair + Highlight */}
      <path
        d="M218 148 C216 108 246 92 276 98 C302 104 306 132 302 150 C295 130 278 122 254 126 C236 129 224 138 218 148 Z"
        fill="url(#navHair)"
      />
      <path
        d="M236 112 Q262 104 284 114"
        fill="none"
        stroke="#475569"
        strokeWidth="3"
        strokeLinecap="round"
      />

      {/* Eyebrows, Eyes with white sclera & specular highlight, Nose, Warm Smile */}
      <path
        d="M236 138 Q244 134 251 138"
        fill="none"
        stroke="#1E293B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <path
        d="M269 138 Q277 134 285 138"
        fill="none"
        stroke="#1E293B"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <ellipse cx="244" cy="148" rx="5.5" ry="4.5" fill="#FFFFFF" />
      <ellipse cx="276" cy="148" rx="5.5" ry="4.5" fill="#FFFFFF" />
      <circle cx="244.5" cy="148" r="3" fill="#0F172A" />
      <circle cx="276.5" cy="148" r="3" fill="#0F172A" />
      <circle cx="245.8" cy="146.8" r="1" fill="#FFFFFF" />
      <circle cx="277.8" cy="146.8" r="1" fill="#FFFFFF" />
      <path
        d="M260 150 L258 161 Q260 163 263 161"
        fill="none"
        stroke="#C97A4B"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <ellipse
        cx="235"
        cy="160"
        rx="6"
        ry="3.2"
        fill="#FB7185"
        fillOpacity="0.28"
      />
      <ellipse
        cx="285"
        cy="160"
        rx="6"
        ry="3.2"
        fill="#FB7185"
        fillOpacity="0.28"
      />
      <path
        d="M249 170 Q260 179 271 170"
        fill="none"
        stroke="#9A3412"
        strokeWidth="2.6"
        strokeLinecap="round"
      />

      {/* Floating Card 1: Career Match */}
      <g className="animate-float" filter="url(#cardDrop)">
        <rect
          x="332"
          y="42"
          width="154"
          height="68"
          rx="16"
          fill="#FFFFFF"
          stroke="#E2E8F0"
        />
        <circle cx="362" cy="76" r="16" fill="#ECFDF5" />
        <path
          d="M355 76 L360 81 L370 70"
          fill="none"
          stroke="#059669"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <rect x="386" y="61" width="80" height="9" rx="4.5" fill="#0F172A" />
        <rect x="386" y="77" width="58" height="7" rx="3.5" fill="#10B981" />
        <rect x="386" y="90" width="68" height="5" rx="2.5" fill="#CBD5E1" />
      </g>

      {/* Floating Card 2: Network & AI Insight */}
      <g className="animate-float-gentle" filter="url(#cardDrop)">
        <rect
          x="32"
          y="52"
          width="148"
          height="64"
          rx="16"
          fill="#FFFFFF"
          stroke="#E2E8F0"
        />
        <circle cx="60" cy="84" r="14" fill="#EEF2FF" />
        <circle
          cx="60"
          cy="84"
          r="6"
          fill="#4F46E5"
          className="animate-ai-dot"
        />
        <rect x="82" y="70" width="76" height="8" rx="4" fill="#4F46E5" />
        <rect x="82" y="84" width="62" height="6" rx="3" fill="#94A3B8" />
        <rect x="82" y="95" width="44" height="5" rx="2.5" fill="#C7D2FE" />
      </g>
    </svg>
  );
}

export function AiCompanionCharacter({
  className = 'w-36 h-36',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 260 260"
      className={className}
      role="img"
      aria-label="OPACT AI Career Strategist Illustration"
    >
      <title>AI Career Strategist</title>
      <defs>
        <linearGradient id="aiAura" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#EEF2FF" />
          <stop offset="100%" stopColor="#F3E8FF" />
        </linearGradient>
        <linearGradient id="aiShell" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#4F46E5" />
          <stop offset="100%" stopColor="#7C3AED" />
        </linearGradient>
      </defs>
      <circle cx="130" cy="130" r="116" fill="url(#aiAura)" />
      <circle
        cx="130"
        cy="130"
        r="98"
        fill="none"
        stroke="#C7D2FE"
        strokeWidth="2"
        strokeDasharray="8 6"
        className="animate-spin-slow"
      />
      <circle
        cx="130"
        cy="130"
        r="78"
        fill="none"
        stroke="#A5B4FC"
        strokeWidth="1.5"
        strokeDasharray="4 6"
        className="animate-spin-reverse"
      />

      {/* Orbiting Data Nodes */}
      <g className="animate-float">
        <rect
          x="20"
          y="64"
          width="54"
          height="28"
          rx="10"
          fill="#FFFFFF"
          stroke="#C7D2FE"
        />
        <circle cx="34" cy="78" r="5" fill="#10B981" />
        <rect x="44" y="75" width="22" height="5" rx="2.5" fill="#4F46E5" />
      </g>
      <g className="animate-float-gentle">
        <rect
          x="184"
          y="156"
          width="56"
          height="28"
          rx="10"
          fill="#FFFFFF"
          stroke="#C7D2FE"
        />
        <circle cx="198" cy="170" r="5" fill="#F59E0B" />
        <rect x="208" y="167" width="24" height="5" rx="2.5" fill="#0F172A" />
      </g>

      {/* Robot / Strategist Core */}
      <line
        x1="130"
        y1="36"
        x2="130"
        y2="58"
        stroke="#4F46E5"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle
        cx="130"
        cy="30"
        r="9"
        fill="#10B981"
        className="animate-ai-dot"
      />
      <rect
        x="64"
        y="58"
        width="132"
        height="96"
        rx="34"
        fill="url(#aiShell)"
      />
      <rect x="78" y="74" width="104" height="54" rx="18" fill="#0F172A" />
      {/* Expressive Glowing Visor Eyes */}
      <ellipse cx="106" cy="100" rx="10" ry="11" fill="#34D399" />
      <ellipse cx="154" cy="100" rx="10" ry="11" fill="#34D399" />
      <circle cx="109" cy="96" r="3" fill="#ECFDF5" />
      <circle cx="157" cy="96" r="3" fill="#ECFDF5" />
      <path
        d="M118 115 Q130 123 142 115"
        fill="none"
        stroke="#A5B4FC"
        strokeWidth="3"
        strokeLinecap="round"
      />
      {/* Shoulders + Badge */}
      <path
        d="M78 164 C78 154 182 154 182 164 L170 208 L90 208 Z"
        fill="#0D9488"
      />
      <circle cx="130" cy="184" r="10" fill="#FFFFFF" fillOpacity="0.9" />
      <polygon points="130,176 133,184 130,192 127,184" fill="#4F46E5" />
    </svg>
  );
}

export function NetworkDuoCharacter({
  className = 'w-48 h-36',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 360 240"
      className={className}
      role="img"
      aria-label="Professionals collaborating in OPACT network"
    >
      <title>Professional Network Duo</title>
      <defs>
        <linearGradient id="netBg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF3C7" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#ECFDF5" stopOpacity="0.7" />
        </linearGradient>
      </defs>
      <rect x="10" y="12" width="340" height="216" rx="28" fill="url(#netBg)" />

      {/* Animated connection bridge */}
      <path
        d="M116 92 Q180 40 244 92"
        fill="none"
        stroke="#0D9488"
        strokeWidth="3.5"
        strokeDasharray="7 5"
      />
      <g className="animate-float">
        <rect
          x="148"
          y="42"
          width="64"
          height="28"
          rx="14"
          fill="#FFFFFF"
          stroke="#10B981"
          strokeWidth="2"
        />
        <circle cx="164" cy="56" r="5" fill="#10B981" />
        <rect x="174" y="53" width="28" height="6" rx="3" fill="#0F5132" />
      </g>

      {/* Left Professional (Indigo Blazer) */}
      <ellipse
        cx="96"
        cy="206"
        rx="48"
        ry="8"
        fill="#0F172A"
        fillOpacity="0.08"
      />
      <path
        d="M52 204 C52 150 68 134 96 134 C124 134 140 150 140 204 Z"
        fill="#4F46E5"
      />
      <polygon points="86,136 106,136 96,174" fill="#FFFFFF" />
      <rect x="88" y="114" width="16" height="24" rx="8" fill="#FDBA74" />
      <ellipse cx="96" cy="96" rx="26" ry="28" fill="#FDBA74" />
      <path
        d="M68 92 C68 68 88 58 108 64 C122 68 124 84 120 94 C112 80 86 78 68 92 Z"
        fill="#1E293B"
      />
      <circle cx="87" cy="94" r="2.6" fill="#0F172A" />
      <circle cx="105" cy="94" r="2.6" fill="#0F172A" />
      <path
        d="M89 107 Q96 113 103 107"
        fill="none"
        stroke="#9A3412"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Right Professional (Teal/Emerald Blazer) */}
      <ellipse
        cx="264"
        cy="206"
        rx="48"
        ry="8"
        fill="#0F172A"
        fillOpacity="0.08"
      />
      <path
        d="M220 204 C220 150 236 134 264 134 C292 134 308 150 308 204 Z"
        fill="#0F5132"
      />
      <polygon points="254,136 274,136 264,174" fill="#FFFFFF" />
      <rect x="256" y="114" width="16" height="24" rx="8" fill="#C68652" />
      <ellipse cx="264" cy="96" rx="26" ry="28" fill="#C68652" />
      <path
        d="M236 96 C236 66 254 58 276 62 C292 66 296 86 292 104 C288 84 264 78 236 96 Z"
        fill="#0F172A"
      />
      <circle cx="255" cy="94" r="2.6" fill="#0F172A" />
      <circle cx="273" cy="94" r="2.6" fill="#0F172A" />
      <path
        d="M257 107 Q264 113 271 107"
        fill="none"
        stroke="#5C2D16"
        strokeWidth="2.2"
        strokeLinecap="round"
      />

      {/* Shared skill chips */}
      <circle cx="180" cy="148" r="20" fill="#FFFFFF" stroke="#E2E8F0" />
      <path
        d="M172 148 L178 154 L189 142"
        fill="none"
        stroke="#2563EB"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function MilestoneCharacter({
  className = 'w-48 h-40',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 320 240"
      className={className}
      role="img"
      aria-label="Career growth and milestone celebration"
    >
      <title>Career Growth Milestones</title>
      <rect x="10" y="12" width="300" height="216" rx="28" fill="#ECFDF5" />
      {/* Terraced Growth Steps */}
      <rect x="44" y="166" width="68" height="44" rx="10" fill="#A7F3D0" />
      <rect x="118" y="130" width="68" height="80" rx="10" fill="#34D399" />
      <rect x="192" y="92" width="84" height="118" rx="12" fill="#0F5132" />

      {/* Achiever Standing on Top Step */}
      <path d="M214 92 L222 58 L244 58 L252 92 Z" fill="#2563EB" />
      <circle cx="233" cy="40" r="14" fill="#FDBA74" />
      <path d="M220 38 C220 26 242 24 246 38 Z" fill="#1E293B" />
      {/* Raised Flag */}
      <line
        x1="258"
        y1="22"
        x2="258"
        y2="92"
        stroke="#F59E0B"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <path
        d="M258 24 L292 34 L258 46 Z"
        fill="#E11D48"
        className="animate-float"
      />

      {/* Sparkles */}
      <circle cx="84" cy="76" r="7" fill="#F59E0B" className="animate-ai-dot" />
      <circle
        cx="144"
        cy="54"
        r="5"
        fill="#4F46E5"
        className="animate-ai-dot"
      />
      <circle
        cx="282"
        cy="70"
        r="6"
        fill="#10B981"
        className="animate-ai-dot"
      />
    </svg>
  );
}

export function LegalDocumentIllustration({
  kind,
  className = 'w-44 h-36',
}: {
  kind: 'terms' | 'privacy';
  className?: string;
}) {
  const isPrivacy = kind === 'privacy';
  return (
    <svg
      viewBox="0 0 280 210"
      className={className}
      role="img"
      aria-label={
        isPrivacy
          ? 'Privacy protection illustration'
          : 'Terms agreement illustration'
      }
    >
      <title>{isPrivacy ? 'Privacy & Security' : 'Platform Terms'}</title>
      <rect
        x="10"
        y="10"
        width="260"
        height="190"
        rx="24"
        fill={isPrivacy ? '#EEF2FF' : '#ECFDF5'}
      />
      {/* Verified Document Card */}
      <rect
        x="48"
        y="34"
        width="126"
        height="142"
        rx="16"
        fill="#FFFFFF"
        stroke="#CBD5E1"
        strokeWidth="2"
      />
      <rect
        x="68"
        y="56"
        width="84"
        height="10"
        rx="5"
        fill={isPrivacy ? '#4F46E5' : '#0F5132'}
      />
      <rect x="68" y="78" width="88" height="7" rx="3.5" fill="#94A3B8" />
      <rect x="68" y="94" width="74" height="7" rx="3.5" fill="#CBD5E1" />
      <rect x="68" y="110" width="86" height="7" rx="3.5" fill="#94A3B8" />
      <rect x="68" y="126" width="60" height="7" rx="3.5" fill="#CBD5E1" />
      <path
        d="M68 152 L82 146 L94 154 L108 148"
        fill="none"
        stroke="#10B981"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* Floating Shield / Lock Seal */}
      <g className="animate-float">
        <path
          d="M196 46 L236 60 V98 C236 124 218 144 196 154 C174 144 156 124 156 98 V60 Z"
          fill={isPrivacy ? '#4F46E5' : '#0D9488'}
        />
        {isPrivacy ? (
          <>
            <rect x="182" y="92" width="28" height="22" rx="6" fill="#FFFFFF" />
            <path
              d="M188 92 V84 A8 8 0 0 1 204 84 V92"
              fill="none"
              stroke="#FFFFFF"
              strokeWidth="3.5"
            />
          </>
        ) : (
          <path
            d="M182 98 L192 108 L212 86"
            fill="none"
            stroke="#FFFFFF"
            strokeWidth="4.5"
            strokeLinecap="round"
          />
        )}
      </g>
    </svg>
  );
}

export function AdminAnalyticsIllustration({
  className = 'w-56 h-40',
}: {
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 340 220"
      className={className}
      role="img"
      aria-label="Platform analytics and workspace oversight"
    >
      <title>Admin Command Analytics</title>
      <rect x="8" y="8" width="324" height="204" rx="26" fill="#EEF2FF" />
      <rect
        x="28"
        y="28"
        width="284"
        height="164"
        rx="18"
        fill="#FFFFFF"
        stroke="#C7D2FE"
        strokeWidth="1.5"
      />
      {/* Header bar */}
      <circle cx="48" cy="46" r="5" fill="#E11D48" />
      <circle cx="64" cy="46" r="5" fill="#F59E0B" />
      <circle cx="80" cy="46" r="5" fill="#10B981" />
      <rect x="104" y="42" width="96" height="8" rx="4" fill="#E2E8F0" />

      {/* Rising Animated Analytics Bars */}
      <rect x="46" y="132" width="24" height="40" rx="6" fill="#C7D2FE" />
      <rect x="80" y="112" width="24" height="60" rx="6" fill="#6366F1" />
      <rect x="114" y="92" width="24" height="80" rx="6" fill="#2563EB" />
      <rect x="148" y="76" width="24" height="96" rx="6" fill="#10B981" />

      {/* Donut Gauge */}
      <circle
        cx="242"
        cy="116"
        r="40"
        fill="none"
        stroke="#EEF2FF"
        strokeWidth="12"
      />
      <circle
        cx="242"
        cy="116"
        r="40"
        fill="none"
        stroke="#4F46E5"
        strokeWidth="12"
        strokeDasharray="170 260"
        strokeLinecap="round"
        className="animate-spin-slow"
      />
      <circle cx="242" cy="116" r="14" fill="#ECFDF5" />
      <path
        d="M236 116 L241 121 L250 110"
        fill="none"
        stroke="#059669"
        strokeWidth="3"
        strokeLinecap="round"
      />
    </svg>
  );
}
