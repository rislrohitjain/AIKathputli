import { CommonModule } from "@angular/common";
import { Component, Input } from "@angular/core";
import { GestureCue } from "../../models/api.models";

@Component({
  selector: "app-puppet-stage",
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="relative w-full h-[470px] md:h-[530px] rounded-2xl overflow-hidden border border-[#D49A3A]/55 shadow-card bg-[#240C14]"
    >
      <!-- Jaipur Twilight Courtyard & Traditional Kathputli Stage Backdrop -->
      <svg
        viewBox="0 0 900 540"
        preserveAspectRatio="xMidYMid slice"
        class="absolute inset-0 w-full h-full pointer-events-none"
      >
        <defs>
          <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#17060C" />
            <stop offset="58%" stop-color="#38121E" />
            <stop offset="100%" stop-color="#240C14" />
          </linearGradient>
          <radialGradient id="stageSpotlight" cx="50%" cy="44%" r="54%">
            <stop offset="0%" stop-color="#F59E0B" stop-opacity="0.28" />
            <stop offset="55%" stop-color="#D97706" stop-opacity="0.09" />
            <stop offset="100%" stop-color="#240C14" stop-opacity="0" />
          </radialGradient>
          <linearGradient id="goldTrim" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#B4761F" />
            <stop offset="50%" stop-color="#FDE68A" />
            <stop offset="100%" stop-color="#D49A3A" />
          </linearGradient>
          <linearGradient id="marbleArch" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFFDF9" stop-opacity="0.16" />
            <stop offset="100%" stop-color="#4A1828" stop-opacity="0.93" />
          </linearGradient>
          <linearGradient id="velvetCurtainL" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#4C0519" />
            <stop offset="65%" stop-color="#881337" />
            <stop offset="100%" stop-color="#4C0519" />
          </linearGradient>
          <radialGradient id="woodFaceMale" cx="40%" cy="34%" r="64%">
            <stop offset="0%" stop-color="#F6C396" />
            <stop offset="55%" stop-color="#D48450" />
            <stop offset="100%" stop-color="#8E4420" />
          </radialGradient>
          <radialGradient id="woodFaceFemale" cx="40%" cy="34%" r="64%">
            <stop offset="0%" stop-color="#F9CEA6" />
            <stop offset="58%" stop-color="#DA8B58" />
            <stop offset="100%" stop-color="#964924" />
          </radialGradient>
          <linearGradient id="leheriyaTurban" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#F59E0B" />
            <stop offset="30%" stop-color="#DC2626" />
            <stop offset="60%" stop-color="#FDE68A" />
            <stop offset="100%" stop-color="#D97706" />
          </linearGradient>
          <linearGradient id="jamaSkirtGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#580C22" />
            <stop offset="28%" stop-color="#9F1239" />
            <stop offset="52%" stop-color="#BE185D" />
            <stop offset="76%" stop-color="#881337" />
            <stop offset="100%" stop-color="#4C0519" />
          </linearGradient>
          <linearGradient id="bandhaniSkirtGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#69101B" />
            <stop offset="32%" stop-color="#DC2626" />
            <stop offset="54%" stop-color="#E11D48" />
            <stop offset="78%" stop-color="#991B1B" />
            <stop offset="100%" stop-color="#5E0B15" />
          </linearGradient>
          <filter id="puppetShadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="9" stdDeviation="6" flood-color="#120408" flood-opacity="0.72" />
          </filter>
        </defs>

        <rect width="900" height="540" fill="url(#skyGrad)" />
        <rect width="900" height="540" fill="url(#stageSpotlight)" />

        <!-- Twilight Stars -->
        <g fill="#FFFDF9" opacity="0.45">
          <circle cx="140" cy="82" r="1.4" />
          <circle cx="240" cy="56" r="1.1" />
          <circle cx="385" cy="94" r="1.3" />
          <circle cx="520" cy="62" r="1.5" />
          <circle cx="660" cy="85" r="1.2" />
          <circle cx="755" cy="58" r="1.4" />
        </g>

        <!-- Distant Hawa Mahal / Amer Silhouette -->
        <g fill="#2C0E18" stroke="#D49A3A" stroke-opacity="0.22" stroke-width="1">
          <path d="M90,430 L90,260 L140,220 L190,260 L190,430 Z" />
          <path d="M200,430 L200,235 L260,195 L320,235 L320,430 Z" />
          <path d="M580,430 L580,235 L640,195 L700,235 L700,430 Z" />
          <path d="M710,430 L710,260 L760,220 L810,260 L810,430 Z" />
          <rect x="330" y="255" width="240" height="175" rx="4" />
          <rect x="360" y="280" width="24" height="36" rx="12" fill="#F59E0B" fill-opacity="0.14" />
          <rect x="405" y="280" width="24" height="36" rx="12" fill="#F59E0B" fill-opacity="0.18" />
          <rect x="450" y="280" width="24" height="36" rx="12" fill="#F59E0B" fill-opacity="0.14" />
          <rect x="495" y="280" width="24" height="36" rx="12" fill="#F59E0B" fill-opacity="0.18" />
        </g>

        <!-- Traditional Crimson Kathputli Theatre Curtains -->
        <path d="M58,100 Q112,240 82,428 L58,428 Z" fill="url(#velvetCurtainL)" stroke="#D49A3A" stroke-opacity="0.45" />
        <path d="M842,100 Q788,240 818,428 L842,428 Z" fill="url(#velvetCurtainL)" stroke="#D49A3A" stroke-opacity="0.45" />

        <!-- Courtyard Makrana Marble Stage Floor & Takht -->
        <path d="M40,425 L860,425 L900,540 L0,540 Z" fill="#320F1B" stroke="#D49A3A" stroke-opacity="0.45" />
        <ellipse cx="450" cy="450" rx="295" ry="28" fill="#F59E0B" fill-opacity="0.12" />
        <ellipse cx="325" cy="456" rx="68" ry="12" fill="#120409" opacity="0.65" />
        <ellipse cx="575" cy="456" rx="74" ry="12" fill="#120409" opacity="0.65" />

        <!-- Glowing Brass Diya Lamps -->
        <g transform="translate(155,418)">
          <path d="M-12,6 Q0,16 12,6 Z" fill="#D97706" />
          <path d="M0,-8 Q6,0 0,6 Q-6,0 0,-8 Z" fill="#F59E0B" />
        </g>
        <g transform="translate(745,418)">
          <path d="M-12,6 Q0,16 12,6 Z" fill="#D97706" />
          <path d="M0,-8 Q6,0 0,6 Q-6,0 0,-8 Z" fill="#F59E0B" />
        </g>

        <!-- Ornate Makrana Marble & Gold Torana Arch Frame -->
        <path
          d="M0,0 L900,0 L900,540 L842,540 L842,155 Q842,95 775,90 Q690,82 650,48 Q550,95 450,36 Q350,95 250,48 Q210,82 125,90 Q58,95 58,155 L58,540 L0,540 Z"
          fill="url(#marbleArch)"
          stroke="url(#goldTrim)"
          stroke-width="2.5"
        />
        <g stroke="#D49A3A" stroke-width="1.4" fill="#F59E0B">
          <line x1="250" y1="48" x2="250" y2="74" />
          <circle cx="250" cy="78" r="4" />
          <line x1="450" y1="36" x2="450" y2="66" />
          <circle cx="450" cy="71" r="5" />
          <line x1="650" y1="48" x2="650" y2="74" />
          <circle cx="650" cy="78" r="4" />
        </g>
      </svg>

      <!-- Active Cue & Stage Header Badge -->
      <div class="relative z-20 flex items-center justify-between px-4 pt-3.5">
        <div
          class="inline-flex items-center gap-2 px-3 py-1 rounded-full jaipur-glass-elevated text-xs font-medium text-[#FCE7F3]"
        >
          <span
            class="w-2 h-2 rounded-full"
            [ngClass]="isSpeaking || isThinking ? 'bg-[#F59E0B] animate-ping' : 'bg-emerald-400'"
          ></span>
          <span>Jaipur Rangmanch</span>
          <span class="text-[#D49A3A]">•</span>
          <span class="tabular-metric text-[#F59E0B] uppercase tracking-wider">{{ cueLabel }}</span>
        </div>

        <div class="hidden sm:flex items-center gap-2 px-3 py-1 rounded-full jaipur-glass text-xs text-[#C8A4B4]">
          <span>लहरिया सूत्रधार</span>
          <span class="text-[#D49A3A]">×</span>
          <span>बांधनी नृत्यांगना</span>
        </div>
      </div>

      <!-- Two Authentic Rajasthani Kathputlis with Hands Bound by Twisted Rassi (रस्सी) -->
      <div class="relative z-10 flex items-center justify-center gap-4 sm:gap-14 h-[385px] md:h-[430px] px-4">
        <!-- KATHPUTLI 1: Leheriya Sutradhar -->
        <div class="flex flex-col items-center">
          <svg
            viewBox="0 0 210 340"
            class="w-44 sm:w-52 h-76 sm:h-[330px] overflow-visible"
            filter="url(#puppetShadow)"
            [ngClass]="puppetAnimationClass"
          >
            <!-- Wooden Sutradhar Control Crossbar (Kattha) & Rassi Loops -->
            <line x1="22" y1="6" x2="182" y2="6" stroke="#78350F" stroke-width="5.5" stroke-linecap="round" />
            <line x1="22" y1="6" x2="182" y2="6" stroke="#D49A3A" stroke-width="2" stroke-linecap="round" />
            <!-- Crossbar Rassi Knot Wraps -->
            <g fill="#FDE68A" stroke="#78350F" stroke-width="0.8">
              <rect x="33" y="2" width="6" height="8" rx="2" />
              <rect x="65" y="2" width="6" height="8" rx="2" />
              <rect x="99" y="2" width="6" height="8" rx="2" />
              <rect x="133" y="2" width="6" height="8" rx="2" />
              <rect x="165" y="2" width="6" height="8" rx="2" />
            </g>

            <!-- Visible Twisted Cotton Rassi (रस्सी) Strings to Head, Shoulders & Wrists -->
            <g stroke-linecap="round">
              <!-- Head crown rassi -->
              <line x1="102" y1="8" x2="102" y2="40" stroke="#F5E6C8" stroke-width="2.1" />
              <line x1="102" y1="8" x2="102" y2="40" stroke="#92400E" stroke-width="1.3" stroke-dasharray="3 3" />
              <!-- Shoulder rassi -->
              <line x1="68" y1="8" x2="72" y2="128" stroke="#E7D3AE" stroke-width="1.8" />
              <line x1="136" y1="8" x2="132" y2="128" stroke="#E7D3AE" stroke-width="1.8" />
              <!-- Left Hand Wrist Rassi (Clearly Bound to Hand!) -->
              <line
                x1="36"
                y1="8"
                [attr.x2]="activeCue === 'namaste' ? 91 : 44"
                [attr.y2]="activeCue === 'namaste' ? 148 : 164"
                stroke="#F5E6C8"
                stroke-width="2.3"
              />
              <line
                x1="36"
                y1="8"
                [attr.x2]="activeCue === 'namaste' ? 91 : 44"
                [attr.y2]="activeCue === 'namaste' ? 148 : 164"
                stroke="#92400E"
                stroke-width="1.4"
                stroke-dasharray="4 3"
              />
              <!-- Right Hand Wrist Rassi (Clearly Bound to Hand!) -->
              <line
                x1="168"
                y1="8"
                [attr.x2]="activeCue === 'namaste' ? 113 : 160"
                [attr.y2]="activeCue === 'namaste' ? 148 : 164"
                stroke="#F5E6C8"
                stroke-width="2.3"
              />
              <line
                x1="168"
                y1="8"
                [attr.x2]="activeCue === 'namaste' ? 113 : 160"
                [attr.y2]="activeCue === 'namaste' ? 148 : 164"
                stroke="#92400E"
                stroke-width="1.4"
                stroke-dasharray="4 3"
              />
            </g>

            <!-- Flowing Pleated Rajasthani Jama Skirt (Authentic Legless Kathputli) -->
            <g [ngClass]="activeCue === 'folk-dance' || activeCue === 'spin' ? 'skirt-flare-active' : ''">
              <path d="M72,175 L132,175 L156,294 Q102,308 48,294 Z" fill="url(#jamaSkirtGrad)" stroke="#F59E0B" stroke-width="2" />
              <g stroke="#4A081A" stroke-opacity="0.68" stroke-width="2">
                <line x1="82" y1="178" x2="66" y2="294" />
                <line x1="94" y1="178" x2="86" y2="298" />
                <line x1="106" y1="178" x2="108" y2="298" />
                <line x1="118" y1="178" x2="128" y2="296" />
                <line x1="128" y1="178" x2="144" y2="292" />
              </g>
              <path d="M51,278 Q102,292 153,278" fill="none" stroke="#FDE68A" stroke-width="3.5" />
              <path d="M49,286 Q102,300 155,286" fill="none" stroke="#F59E0B" stroke-width="2" stroke-dasharray="5 3" />
              <g fill="#FFFDF9" stroke="#F59E0B" stroke-width="1" opacity="0.9">
                <polygon points="72,262 76,267 72,272 68,267" />
                <polygon points="102,266 106,271 102,276 98,271" />
                <polygon points="132,262 136,267 132,272 128,267" />
              </g>
              <g fill="#F59E0B" stroke="#78350F" stroke-width="0.8">
                <circle cx="56" cy="298" r="3.5" />
                <circle cx="78" cy="303" r="3.5" />
                <circle cx="102" cy="305" r="4" />
                <circle cx="126" cy="303" r="3.5" />
                <circle cx="148" cy="298" r="3.5" />
              </g>
            </g>

            <!-- Embroidered Angrakha Jacket & Kamarbandh -->
            <path d="M72,126 L132,126 L140,180 Q102,190 64,180 Z" fill="#881337" stroke="#F59E0B" stroke-width="2" />
            <path d="M75,128 L102,158 L129,128" fill="none" stroke="#FDE68A" stroke-width="2.2" />
            <path d="M84,126 Q102,148 120,126" fill="none" stroke="#FFFDF9" stroke-width="2.4" stroke-dasharray="2 3" />
            <rect x="66" y="168" width="72" height="11" rx="3" fill="#F59E0B" stroke="#78350F" stroke-width="1" />
            <path d="M118,176 L132,216 L121,219 L111,179 Z" fill="#D97706" stroke="#FDE68A" stroke-width="1" />

            <!-- Stuffed Cloth Left Arm + Rassi Wrist Knot + Carved Paddle Hand -->
            <g [ngClass]="activeCue === 'wave' || activeCue === 'folk-dance' ? 'arm-wave-active' : ''">
              <path
                [attr.d]="activeCue === 'namaste' ? 'M72,132 Q62,156 91,148' : 'M72,132 Q46,148 44,164'"
                fill="none"
                stroke="#B45309"
                stroke-width="12"
                stroke-linecap="round"
              />
              <path
                [attr.d]="activeCue === 'namaste' ? 'M72,132 Q62,156 91,148' : 'M72,132 Q46,148 44,164'"
                fill="none"
                stroke="#FDE68A"
                stroke-width="2"
                stroke-dasharray="3 4"
              />
              <!-- Stuffed Kathputli Hand -->
              <ellipse [attr.cx]="activeCue === 'namaste' ? 94 : 43" [attr.cy]="activeCue === 'namaste' ? 149 : 171" rx="5.5" ry="7.5" fill="url(#woodFaceMale)" stroke="#6B2C11" stroke-width="1.2" />
              <!-- Tied Rassi Wrist Knot Wrap -->
              <rect [attr.x]="activeCue === 'namaste' ? 88 : 39" [attr.y]="activeCue === 'namaste' ? 145 : 161" width="9" height="4.5" rx="2" fill="#F5E6C8" stroke="#92400E" stroke-width="1.1" />
            </g>

            <!-- Stuffed Cloth Right Arm + Rassi Wrist Knot + Carved Paddle Hand -->
            <g [ngClass]="activeCue === 'folk-dance' ? 'arm-dance-right' : ''">
              <path
                [attr.d]="activeCue === 'namaste' ? 'M132,132 Q142,156 113,148' : 'M132,132 Q158,148 160,164'"
                fill="none"
                stroke="#B45309"
                stroke-width="12"
                stroke-linecap="round"
              />
              <path
                [attr.d]="activeCue === 'namaste' ? 'M132,132 Q142,156 113,148' : 'M132,132 Q158,148 160,164'"
                fill="none"
                stroke="#FDE68A"
                stroke-width="2"
                stroke-dasharray="3 4"
              />
              <ellipse [attr.cx]="activeCue === 'namaste' ? 110 : 161" [attr.cy]="activeCue === 'namaste' ? 149 : 171" rx="5.5" ry="7.5" fill="url(#woodFaceMale)" stroke="#6B2C11" stroke-width="1.2" />
              <rect [attr.x]="activeCue === 'namaste' ? 107 : 156" [attr.y]="activeCue === 'namaste' ? 145 : 161" width="9" height="4.5" rx="2" fill="#F5E6C8" stroke="#92400E" stroke-width="1.1" />
            </g>

            <!-- Hand-Carved Lacquered Wooden Head -->
            <g [ngClass]="isSpeaking ? 'head-speak-active' : ''">
              <rect x="94" y="114" width="16" height="14" rx="4" fill="#A1552B" />
              <ellipse cx="102" cy="95" rx="23" ry="25" fill="url(#woodFaceMale)" stroke="#5C230C" stroke-width="1.5" />
              <circle cx="88" cy="100" r="4.5" fill="#DC2626" opacity="0.24" />
              <circle cx="116" cy="100" r="4.5" fill="#DC2626" opacity="0.24" />
              <ellipse cx="95" cy="83" rx="6" ry="3" fill="#FFFDF9" opacity="0.22" />

              <path d="M102,75 L104.5,83 L99.5,83 Z" fill="#DC2626" />
              <circle cx="102" cy="85" r="1.4" fill="#FDE68A" />

              <path d="M84,91 Q91,86 98,91 Q91,95 84,91 Z" fill="#FFFDF9" stroke="#1C080F" stroke-width="1.4" />
              <circle cx="91" cy="91" r="2.7" fill="#2A0F0A" />
              <circle cx="91.8" cy="90.2" r="0.9" fill="#FFFDF9" />
              <path d="M83,86 Q91,82 98,86" fill="none" stroke="#1C080F" stroke-width="2" stroke-linecap="round" />

              <path d="M106,91 Q113,86 120,91 Q113,95 106,91 Z" fill="#FFFDF9" stroke="#1C080F" stroke-width="1.4" />
              <circle cx="113" cy="91" r="2.7" fill="#2A0F0A" />
              <circle cx="113.8" cy="90.2" r="0.9" fill="#FFFDF9" />
              <path d="M106,86 Q113,82 121,86" fill="none" stroke="#1C080F" stroke-width="2" stroke-linecap="round" />

              <path d="M102,89 L100,98 L104,99" fill="none" stroke="#7A3818" stroke-width="1.3" stroke-linecap="round" />

              <path d="M83,104 Q92,98 102,104 Q112,98 121,104" fill="none" stroke="#1C080F" stroke-width="2.8" stroke-linecap="round" />
              <path d="M83,104 Q79,101 81,98" fill="none" stroke="#1C080F" stroke-width="2" stroke-linecap="round" />
              <path d="M121,104 Q125,101 123,98" fill="none" stroke="#1C080F" stroke-width="2" stroke-linecap="round" />
              <path d="M96,110 Q102,114 108,110" fill="none" stroke="#991B1B" stroke-width="1.8" stroke-linecap="round" />

              <path d="M70,72 Q68,42 102,38 Q136,42 134,72 Q118,80 102,77 Q86,80 70,72 Z" fill="url(#leheriyaTurban)" stroke="#FFFDF9" stroke-width="1.2" />
              <path d="M72,64 Q102,48 132,64" fill="none" stroke="#FFFDF9" stroke-width="2.2" opacity="0.85" />
              <path d="M74,55 Q102,42 130,55" fill="none" stroke="#7F1D1D" stroke-width="2.6" opacity="0.8" />
              <path d="M108,40 Q126,14 134,34 Q120,44 108,40 Z" fill="#FFFDF9" stroke="#D97706" stroke-width="1.2" />
              <circle cx="106" cy="44" r="5" fill="#F59E0B" stroke="#FFFDF9" stroke-width="1.4" />
              <circle cx="106" cy="44" r="2" fill="#DC2626" />
            </g>
          </svg>
          <span class="mt-1 text-[11px] font-semibold tracking-wide text-[#FDE68A]">
            लहरिया सूत्रधार • Leheriya Sutradhar
          </span>
        </div>

        <!-- KATHPUTLI 2: Bandhani Nrityangana -->
        <div class="flex flex-col items-center">
          <svg
            viewBox="0 0 210 340"
            class="w-44 sm:w-52 h-76 sm:h-[330px] overflow-visible"
            filter="url(#puppetShadow)"
            [ngClass]="puppetAnimationClass"
          >
            <!-- Wooden Sutradhar Control Crossbar & Rassi Loops -->
            <line x1="22" y1="6" x2="182" y2="6" stroke="#78350F" stroke-width="5.5" stroke-linecap="round" />
            <line x1="22" y1="6" x2="182" y2="6" stroke="#D49A3A" stroke-width="2" stroke-linecap="round" />
            <g fill="#FDE68A" stroke="#78350F" stroke-width="0.8">
              <rect x="35" y="2" width="6" height="8" rx="2" />
              <rect x="67" y="2" width="6" height="8" rx="2" />
              <rect x="99" y="2" width="6" height="8" rx="2" />
              <rect x="131" y="2" width="6" height="8" rx="2" />
              <rect x="163" y="2" width="6" height="8" rx="2" />
            </g>

            <!-- Visible Twisted Cotton Rassi (रस्सी) Strings Bound to Head, Shoulders & Wrists -->
            <g stroke-linecap="round">
              <line x1="102" y1="8" x2="102" y2="48" stroke="#F5E6C8" stroke-width="2.1" />
              <line x1="102" y1="8" x2="102" y2="48" stroke="#92400E" stroke-width="1.3" stroke-dasharray="3 3" />
              <line x1="70" y1="8" x2="76" y2="128" stroke="#E7D3AE" stroke-width="1.8" />
              <line x1="134" y1="8" x2="128" y2="128" stroke="#E7D3AE" stroke-width="1.8" />
              <!-- Left Hand Wrist Rassi -->
              <line
                x1="38"
                y1="8"
                [attr.x2]="activeCue === 'namaste' ? 91 : 46"
                [attr.y2]="activeCue === 'namaste' ? 147 : 163"
                stroke="#F5E6C8"
                stroke-width="2.3"
              />
              <line
                x1="38"
                y1="8"
                [attr.x2]="activeCue === 'namaste' ? 91 : 46"
                [attr.y2]="activeCue === 'namaste' ? 147 : 163"
                stroke="#92400E"
                stroke-width="1.4"
                stroke-dasharray="4 3"
              />
              <!-- Right Hand Wrist Rassi -->
              <line
                x1="166"
                y1="8"
                [attr.x2]="activeCue === 'namaste' ? 113 : 158"
                [attr.y2]="activeCue === 'namaste' ? 147 : 163"
                stroke="#F5E6C8"
                stroke-width="2.3"
              />
              <line
                x1="166"
                y1="8"
                [attr.x2]="activeCue === 'namaste' ? 113 : 158"
                [attr.y2]="activeCue === 'namaste' ? 147 : 163"
                stroke="#92400E"
                stroke-width="1.4"
                stroke-dasharray="4 3"
              />
            </g>

            <!-- Flowing Bandhani Odhani Back Drape -->
            <path d="M62,72 Q102,44 142,72 L156,196 Q102,208 48,196 Z" fill="#881337" stroke="#F59E0B" stroke-width="1.8" />

            <!-- Swirling Pleated Bandhani Ghagra Skirt -->
            <g [ngClass]="activeCue === 'folk-dance' || activeCue === 'spin' ? 'skirt-flare-active' : ''">
              <path d="M78,166 L126,166 L162,294 Q102,310 42,294 Z" fill="url(#bandhaniSkirtGrad)" stroke="#F59E0B" stroke-width="2.2" />
              <g stroke="#4C0519" stroke-opacity="0.65" stroke-width="2">
                <line x1="84" y1="168" x2="62" y2="294" />
                <line x1="96" y1="168" x2="86" y2="299" />
                <line x1="108" y1="168" x2="112" y2="299" />
                <line x1="120" y1="168" x2="138" y2="294" />
              </g>
              <g fill="#FDE68A" opacity="0.9">
                <circle cx="88" cy="196" r="2.2" />
                <circle cx="116" cy="196" r="2.2" />
                <circle cx="76" cy="224" r="2.4" />
                <circle cx="102" cy="228" r="2.4" />
                <circle cx="128" cy="224" r="2.4" />
                <circle cx="66" cy="252" r="2.4" />
                <circle cx="92" cy="256" r="2.4" />
                <circle cx="114" cy="256" r="2.4" />
                <circle cx="138" cy="252" r="2.4" />
              </g>
              <path d="M47,274 Q102,290 157,274" fill="none" stroke="#FDE68A" stroke-width="3.6" />
              <path d="M44,284 Q102,300 160,284" fill="none" stroke="#F59E0B" stroke-width="2" stroke-dasharray="5 3" />
              <g fill="#F59E0B" stroke="#78350F" stroke-width="0.8">
                <circle cx="52" cy="298" r="3.5" />
                <circle cx="77" cy="303" r="3.5" />
                <circle cx="102" cy="306" r="4" />
                <circle cx="127" cy="303" r="3.5" />
                <circle cx="152" cy="298" r="3.5" />
              </g>
            </g>

            <!-- Embroidered Choli & Traditional Aad Necklace -->
            <path d="M76,124 L128,124 L124,168 Q102,175 80,168 Z" fill="#9F1239" stroke="#F59E0B" stroke-width="1.8" />
            <path d="M86,126 Q102,140 118,126" fill="none" stroke="#FDE68A" stroke-width="3.5" />
            <circle cx="102" cy="135" r="3" fill="#DC2626" stroke="#FDE68A" stroke-width="1" />

            <!-- Stuffed Cloth Left Arm + Lac Bangles + Rassi Wrist Knot + Carved Hand -->
            <g [ngClass]="activeCue === 'wave' || activeCue === 'folk-dance' ? 'arm-wave-active' : ''">
              <path
                [attr.d]="activeCue === 'namaste' ? 'M76,130 Q66,154 91,147' : 'M76,130 Q50,146 46,163'"
                fill="none"
                stroke="#BE123C"
                stroke-width="11"
                stroke-linecap="round"
              />
              <ellipse [attr.cx]="activeCue === 'namaste' ? 94 : 45" [attr.cy]="activeCue === 'namaste' ? 148 : 170" rx="5" ry="7" fill="url(#woodFaceFemale)" stroke="#881337" stroke-width="1.2" />
              <rect [attr.x]="activeCue === 'namaste' ? 88 : 41" [attr.y]="activeCue === 'namaste' ? 144 : 160" width="9" height="4.5" rx="2" fill="#F5E6C8" stroke="#92400E" stroke-width="1.1" />
            </g>

            <!-- Stuffed Cloth Right Arm + Rassi Wrist Knot + Carved Hand -->
            <g [ngClass]="activeCue === 'folk-dance' ? 'arm-dance-right' : ''">
              <path
                [attr.d]="activeCue === 'namaste' ? 'M128,130 Q138,154 113,147' : 'M128,130 Q154,146 158,163'"
                fill="none"
                stroke="#BE123C"
                stroke-width="11"
                stroke-linecap="round"
              />
              <ellipse [attr.cx]="activeCue === 'namaste' ? 110 : 159" [attr.cy]="activeCue === 'namaste' ? 148 : 170" rx="5" ry="7" fill="url(#woodFaceFemale)" stroke="#881337" stroke-width="1.2" />
              <rect [attr.x]="activeCue === 'namaste' ? 107 : 154" [attr.y]="activeCue === 'namaste' ? 144 : 160" width="9" height="4.5" rx="2" fill="#F5E6C8" stroke="#92400E" stroke-width="1.1" />
            </g>

            <!-- Hand-Carved Lacquered Wooden Head -->
            <g [ngClass]="isSpeaking ? 'head-speak-active' : ''">
              <rect x="95" y="112" width="14" height="14" rx="4" fill="#A95C32" />
              <ellipse cx="102" cy="84" rx="26" ry="23" fill="#18060C" />
              <path d="M74,76 Q102,48 130,76" fill="none" stroke="#F59E0B" stroke-width="3" />

              <ellipse cx="102" cy="94" rx="21" ry="22.5" fill="url(#woodFaceFemale)" stroke="#6B201B" stroke-width="1.4" />
              <circle cx="89" cy="99" r="4.2" fill="#E11D48" opacity="0.24" />
              <circle cx="115" cy="99" r="4.2" fill="#E11D48" opacity="0.24" />
              <ellipse cx="96" cy="82" rx="5" ry="2.5" fill="#FFFDF9" opacity="0.2" />

              <circle cx="102" cy="72" r="5" fill="#F59E0B" stroke="#FFFDF9" stroke-width="1.2" />
              <circle cx="102" cy="72" r="2.2" fill="#DC2626" />
              <circle cx="102" cy="83" r="2.3" fill="#DC2626" />

              <circle cx="79" cy="100" r="4.5" fill="#F59E0B" stroke="#78350F" stroke-width="0.8" />
              <circle cx="125" cy="100" r="4.5" fill="#F59E0B" stroke="#78350F" stroke-width="0.8" />

              <path d="M86,91 Q92,86.5 98,91 Q92,94.5 86,91 Z" fill="#FFFDF9" stroke="#1C080F" stroke-width="1.4" />
              <circle cx="92" cy="91" r="2.5" fill="#2A0F0A" />
              <circle cx="92.8" cy="90.2" r="0.8" fill="#FFFDF9" />
              <path d="M85,86.5 Q92,83 98,86.5" fill="none" stroke="#1C080F" stroke-width="1.7" stroke-linecap="round" />

              <path d="M106,91 Q112,86.5 118,91 Q112,94.5 106,91 Z" fill="#FFFDF9" stroke="#1C080F" stroke-width="1.4" />
              <circle cx="112" cy="91" r="2.5" fill="#2A0F0A" />
              <circle cx="112.8" cy="90.2" r="0.8" fill="#FFFDF9" />
              <path d="M106,86.5 Q112,83 119,86.5" fill="none" stroke="#1C080F" stroke-width="1.7" stroke-linecap="round" />

              <circle cx="106" cy="99" r="3.6" fill="none" stroke="#FDE68A" stroke-width="1.4" />
              <path d="M96,107 Q102,112 108,107" fill="none" stroke="#9F1239" stroke-width="1.9" stroke-linecap="round" />
            </g>
          </svg>
          <span class="mt-1 text-[11px] font-semibold tracking-wide text-[#FCE7F3]">
            बांधनी नृत्यांगना • Bandhani Nrityangana
          </span>
        </div>
      </div>

      <!-- Simple 2-Line Hindi Tagline Inside Stage Top-Center -->
    </div>
  `,
})
export class PuppetStageComponent {
  @Input() activeCue: GestureCue = "idle";
  @Input() isSpeaking = false;
  @Input() isThinking = false;

  get puppetAnimationClass(): string {
    switch (this.activeCue) {
      case "namaste":
        return "puppet-namaste";
      case "wave":
        return "puppet-wave";
      case "spin":
        return "puppet-spin";
      case "folk-dance":
        return "puppet-folk-dance";
      default:
        return "puppet-idle";
    }
  }

  get cueLabel(): string {
    switch (this.activeCue) {
      case "namaste":
        return "नमस्ते / प्रणाम";
      case "wave":
        return "अभिवादन Wave";
      case "spin":
        return "शाही चक्कर Spin";
      case "folk-dance":
        return "घूमर लोक नृत्य";
      case "chat":
        return "कथा वाचन";
      default:
        return "रंगमंच तैयार";
    }
  }
}
