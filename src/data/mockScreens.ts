function toSvgDataUri(svg: string): string {
  const cleaned = svg.replace(/\s+/g, ' ').trim();
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(cleaned)}`;
}

const STATUS_BAR = `
  <rect x="0" y="0" width="390" height="44" fill="#ffffff"/>
  <text x="28" y="29" font-family="system-ui, -apple-system, sans-serif" font-size="14" font-weight="600" fill="#0f172a">9:41</text>
  <rect x="135" y="10" width="120" height="24" rx="12" fill="#0f172a"/>
  <rect x="334" y="18" width="24" height="12" rx="3" stroke="#0f172a" stroke-width="1.5" fill="none"/>
  <rect x="337" y="21" width="18" height="6" rx="1.5" fill="#0f172a"/>
  <rect x="360" y="21" width="2" height="6" rx="1" fill="#0f172a"/>
`;

const STEP_1_SVG = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844">
  <rect width="390" height="844" fill="#f1f5f9"/>
  ${STATUS_BAR}
  <rect x="0" y="44" width="390" height="58" fill="#1e3a8a"/>
  <text x="24" y="80" font-family="system-ui, sans-serif" font-size="20" font-weight="700" fill="#ffffff">WingHR</text>
  <text x="304" y="79" font-family="system-ui, sans-serif" font-size="13" fill="#bfdbfe">Home</text>

  <!-- Welcome Banner -->
  <rect x="16" y="118" width="358" height="72" rx="14" fill="#ffffff" stroke="#e2e8f0"/>
  <circle cx="48" cy="154" r="18" fill="#dbeafe"/>
  <text x="48" y="159" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#1d4ed8">HR</text>
  <text x="78" y="148" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#0f172a">Welcome back</text>
  <text x="78" y="168" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Employee Self-Service Portal</text>

  <!-- Your Messages Section -->
  <text x="20" y="220" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#334155">Your Messages</text>
  <rect x="16" y="232" width="358" height="96" rx="14" fill="#ffffff" stroke="#e2e8f0"/>
  <rect x="30" y="248" width="6" height="64" rx="3" fill="#2563eb"/>
  <text x="48" y="264" font-family="system-ui, sans-serif" font-size="13" font-weight="700" fill="#0f172a">Annual Personal Data Update Notice</text>
  <text x="48" y="284" font-family="system-ui, sans-serif" font-size="12" fill="#475569">Please review and confirm your profile</text>
  <text x="48" y="302" font-family="system-ui, sans-serif" font-size="12" fill="#1d4ed8" font-weight="600">Deadline: 2026/12/24</text>

  <!-- Personal Information Area -->
  <text x="20" y="366" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#334155">Personal Information Area</text>
  <rect x="16" y="378" width="358" height="230" rx="16" fill="#ffffff" stroke="#e2e8f0"/>

  <!-- Grid Tile 1: Personal Info -->
  <rect x="34" y="402" width="96" height="92" rx="14" fill="#eff6ff" stroke="#bfdbfe"/>
  <circle cx="82" cy="436" r="18" fill="#2563eb"/>
  <circle cx="82" cy="431" r="6" fill="#ffffff"/>
  <path d="M72 447 C72 441 92 441 92 447" fill="#ffffff"/>
  <text x="82" y="476" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#1e3a8a">Personal Info</text>

  <!-- Grid Tile 2: Attendance -->
  <rect x="147" y="402" width="96" height="92" rx="14" fill="#f8fafc" stroke="#e2e8f0"/>
  <rect x="181" y="422" width="28" height="26" rx="6" fill="#cbd5e1"/>
  <text x="195" y="476" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="500" fill="#475569">Attendance</text>

  <!-- Grid Tile 3: Leave -->
  <rect x="260" y="402" width="96" height="92" rx="14" fill="#f8fafc" stroke="#e2e8f0"/>
  <rect x="294" y="422" width="28" height="26" rx="6" fill="#cbd5e1"/>
  <text x="308" y="476" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="500" fill="#475569">Leave Request</text>

  <!-- Row 2 Tiles -->
  <rect x="34" y="506" width="96" height="84" rx="14" fill="#f8fafc" stroke="#e2e8f0"/>
  <text x="82" y="556" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Payroll</text>

  <rect x="147" y="506" width="96" height="84" rx="14" fill="#f8fafc" stroke="#e2e8f0"/>
  <text x="195" y="556" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Documents</text>

  <rect x="260" y="506" width="96" height="84" rx="14" fill="#f8fafc" stroke="#e2e8f0"/>
  <text x="308" y="556" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Benefits</text>

  <!-- Bottom Tab Bar -->
  <rect x="0" y="776" width="390" height="68" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="65" y="814" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" font-weight="700" fill="#1d4ed8">Home</text>
  <text x="195" y="814" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#94a3b8">Calendar</text>
  <text x="325" y="814" text-anchor="middle" font-family="system-ui, sans-serif" font-size="11" fill="#94a3b8">Profile</text>
</svg>
`);

const STEP_2_SVG = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844">
  <rect width="390" height="844" fill="#f1f5f9"/>
  ${STATUS_BAR}
  <rect x="0" y="44" width="390" height="58" fill="#1e3a8a"/>
  <text x="20" y="80" font-family="system-ui, sans-serif" font-size="15" fill="#bfdbfe">Back</text>
  <text x="195" y="80" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#ffffff">Message Detail</text>

  <!-- Notice Card -->
  <rect x="16" y="120" width="358" height="560" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="36" y="160" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#0f172a">Annual Personal Data Update</text>
  <text x="36" y="184" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Human Resources · Posted Dec 2026</text>
  <line x1="36" y1="202" x2="354" y2="202" stroke="#e2e8f0"/>

  <text x="36" y="234" font-family="system-ui, sans-serif" font-size="13" fill="#334155">Dear Colleagues,</text>
  <text x="36" y="262" font-family="system-ui, sans-serif" font-size="13" fill="#334155">Please complete your annual personal data</text>
  <text x="36" y="282" font-family="system-ui, sans-serif" font-size="13" fill="#334155">verification on WingHR by:</text>

  <rect x="36" y="300" width="318" height="44" rx="10" fill="#eff6ff" stroke="#bfdbfe"/>
  <text x="195" y="327" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#1d4ed8">Deadline: December 24, 2026</text>

  <text x="36" y="380" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#0f172a">How to complete:</text>

  <rect x="36" y="398" width="318" height="52" rx="10" fill="#f8fafc" stroke="#e2e8f0"/>
  <text x="52" y="429" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#1e293b">1. Review your current details</text>

  <rect x="36" y="460" width="318" height="52" rx="10" fill="#f8fafc" stroke="#e2e8f0"/>
  <text x="52" y="491" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#1e293b">2. Edit any outdated information</text>

  <rect x="36" y="522" width="318" height="52" rx="10" fill="#f8fafc" stroke="#e2e8f0"/>
  <text x="52" y="553" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#1e293b">3. Tap "Complete Data Update"</text>

  <text x="36" y="618" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Even if no changes are needed, please open</text>
  <text x="36" y="636" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Personal Info and submit your confirmation.</text>
</svg>
`);

const STEP_3_SVG = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844">
  <rect width="390" height="844" fill="#f1f5f9"/>
  ${STATUS_BAR}
  <rect x="0" y="44" width="390" height="58" fill="#1e3a8a"/>
  <text x="195" y="80" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#ffffff">Personal Info</text>

  <!-- Redacted profile fields in background -->
  <rect x="16" y="124" width="358" height="620" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="36" y="160" font-family="system-ui, sans-serif" font-size="12" fill="#94a3b8">Full Name</text>
  <rect x="36" y="170" width="160" height="18" rx="4" fill="#0f172a"/>
  <text x="36" y="220" font-family="system-ui, sans-serif" font-size="12" fill="#94a3b8">Passport Name</text>
  <rect x="36" y="230" width="190" height="18" rx="4" fill="#0f172a"/>
  <text x="36" y="280" font-family="system-ui, sans-serif" font-size="12" fill="#94a3b8">Date of Birth</text>
  <rect x="36" y="290" width="120" height="18" rx="4" fill="#0f172a"/>

  <!-- Dimmed Modal Backdrop -->
  <rect x="0" y="44" width="390" height="800" fill="#0f172a" fill-opacity="0.58"/>

  <!-- Instruction Modal Pop-up -->
  <rect x="34" y="256" width="322" height="314" rx="20" fill="#ffffff"/>
  <text x="195" y="302" text-anchor="middle" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#0f172a">Profile Editing Guide</text>
  <line x1="56" y1="322" x2="334" y2="322" stroke="#e2e8f0"/>
  <text x="58" y="356" font-family="system-ui, sans-serif" font-size="13" fill="#334155">• Review all sections on your profile page.</text>
  <text x="58" y="388" font-family="system-ui, sans-serif" font-size="13" fill="#334155">• Tap the pencil icon next to any section</text>
  <text x="68" y="408" font-family="system-ui, sans-serif" font-size="13" fill="#334155">to update outdated personal details.</text>
  <text x="58" y="440" font-family="system-ui, sans-serif" font-size="13" fill="#334155">• When finished, tap "Complete Data</text>
  <text x="68" y="460" font-family="system-ui, sans-serif" font-size="13" fill="#334155">Update" at the top of the screen.</text>

  <!-- Primary Action Button: I Understand -->
  <rect x="62" y="494" width="266" height="48" rx="12" fill="#2563eb"/>
  <text x="195" y="523" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#ffffff">I Understand</text>
</svg>
`);

const STEP_4_SVG = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844">
  <rect width="390" height="844" fill="#f1f5f9"/>
  ${STATUS_BAR}
  <rect x="0" y="44" width="390" height="58" fill="#1e3a8a"/>
  <text x="20" y="80" font-family="system-ui, sans-serif" font-size="14" fill="#bfdbfe">Back</text>
  <text x="195" y="80" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#ffffff">Personal Info</text>

  <!-- Top Action Bar with Complete Data Update -->
  <rect x="16" y="116" width="358" height="60" rx="14" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="32" y="151" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#475569">Annual Review 2026</text>
  <rect x="194" y="127" width="166" height="38" rx="10" fill="#2563eb"/>
  <text x="277" y="150" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" font-weight="700" fill="#ffffff">Complete Data Update</text>

  <!-- Basic Information Card (Redacted PII) -->
  <rect x="16" y="190" width="358" height="352" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="34" y="222" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#0f172a">Basic Information</text>

  <!-- Pencil Edit Button -->
  <rect x="316" y="200" width="40" height="34" rx="8" fill="#eff6ff" stroke="#bfdbfe"/>
  <path d="M330 223 L342 211 L346 215 L334 227 L329 228 Z" fill="#1d4ed8"/>

  <line x1="34" y1="242" x2="356" y2="242" stroke="#e2e8f0"/>

  <!-- Redacted Rows -->
  <text x="34" y="268" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Name</text>
  <rect x="164" y="255" width="146" height="16" rx="3" fill="#0f172a"/>

  <text x="34" y="308" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Passport Name</text>
  <rect x="164" y="295" width="174" height="16" rx="3" fill="#0f172a"/>

  <text x="34" y="348" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Date of Birth</text>
  <rect x="164" y="335" width="112" height="16" rx="3" fill="#0f172a"/>

  <text x="34" y="388" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Marital Status</text>
  <rect x="164" y="375" width="84" height="16" rx="3" fill="#0f172a"/>

  <text x="34" y="428" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Nationality</text>
  <rect x="164" y="415" width="118" height="16" rx="3" fill="#0f172a"/>

  <text x="34" y="468" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Personal Email</text>
  <rect x="164" y="455" width="176" height="16" rx="3" fill="#0f172a"/>

  <text x="34" y="508" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Mobile Phone</text>
  <rect x="164" y="495" width="132" height="16" rx="3" fill="#0f172a"/>

  <!-- Emergency Contact Card (Redacted PII) -->
  <rect x="16" y="556" width="358" height="172" rx="16" fill="#ffffff" stroke="#e2e8f0"/>
  <text x="34" y="588" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#0f172a">Emergency Contact</text>
  <rect x="316" y="566" width="40" height="34" rx="8" fill="#eff6ff" stroke="#bfdbfe"/>
  <path d="M330 589 L342 577 L346 581 L334 593 L329 594 Z" fill="#1d4ed8"/>
  <line x1="34" y1="608" x2="356" y2="608" stroke="#e2e8f0"/>

  <text x="34" y="638" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Contact Name</text>
  <rect x="164" y="625" width="136" height="16" rx="3" fill="#0f172a"/>

  <text x="34" y="678" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Relationship</text>
  <rect x="164" y="665" width="90" height="16" rx="3" fill="#0f172a"/>

  <text x="34" y="712" font-family="system-ui, sans-serif" font-size="12" fill="#64748b">Phone Number</text>
  <rect x="164" y="699" width="144" height="16" rx="3" fill="#0f172a"/>
</svg>
`);

const STEP_5_SVG = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844">
  <rect width="390" height="844" fill="#f1f5f9"/>
  ${STATUS_BAR}
  <rect x="0" y="44" width="390" height="58" fill="#1e3a8a"/>
  <text x="195" y="80" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#ffffff">Personal Info</text>

  <!-- Redacted backdrop -->
  <rect x="16" y="124" width="358" height="220" rx="16" fill="#ffffff"/>
  <rect x="36" y="160" width="180" height="16" rx="3" fill="#0f172a"/>
  <rect x="36" y="196" width="150" height="16" rx="3" fill="#0f172a"/>

  <rect x="0" y="44" width="390" height="800" fill="#0f172a" fill-opacity="0.58"/>

  <!-- Declaration Modal -->
  <rect x="28" y="230" width="334" height="364" rx="20" fill="#ffffff"/>
  <text x="195" y="274" text-anchor="middle" font-family="system-ui, sans-serif" font-size="17" font-weight="700" fill="#0f172a">Declaration &amp; Confirmation</text>
  <line x1="48" y1="294" x2="342" y2="294" stroke="#e2e8f0"/>

  <text x="50" y="328" font-family="system-ui, sans-serif" font-size="13" fill="#334155">I hereby confirm that I have reviewed my</text>
  <text x="50" y="350" font-family="system-ui, sans-serif" font-size="13" fill="#334155">personal information in WingHR and that</text>
  <text x="50" y="372" font-family="system-ui, sans-serif" font-size="13" fill="#334155">all details provided are accurate, complete,</text>
  <text x="50" y="394" font-family="system-ui, sans-serif" font-size="13" fill="#334155">and up to date for 2026 HR records.</text>

  <rect x="50" y="418" width="290" height="44" rx="10" fill="#f8fafc" stroke="#e2e8f0"/>
  <text x="66" y="445" font-family="system-ui, sans-serif" font-size="12" fill="#475569">Employee:</text>
  <rect x="134" y="432" width="128" height="15" rx="3" fill="#0f172a"/>

  <!-- Buttons -->
  <rect x="50" y="484" width="290" height="46" rx="12" fill="#2563eb"/>
  <text x="195" y="512" text-anchor="middle" font-family="system-ui, sans-serif" font-size="14" font-weight="700" fill="#ffffff">Confirm Details and Submit</text>

  <rect x="50" y="540" width="290" height="38" rx="10" fill="#f1f5f9"/>
  <text x="195" y="564" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" font-weight="600" fill="#475569">Cancel</text>
</svg>
`);

const STEP_6_SVG = toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844">
  <rect width="390" height="844" fill="#f1f5f9"/>
  ${STATUS_BAR}
  <rect x="0" y="44" width="390" height="58" fill="#1e3a8a"/>
  <text x="195" y="80" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#ffffff">Personal Info</text>

  <rect x="16" y="124" width="358" height="220" rx="16" fill="#ffffff"/>
  <rect x="36" y="160" width="180" height="16" rx="3" fill="#0f172a"/>

  <rect x="0" y="44" width="390" height="800" fill="#0f172a" fill-opacity="0.58"/>

  <!-- Success Dialog -->
  <rect x="44" y="288" width="302" height="248" rx="20" fill="#ffffff"/>
  <circle cx="195" cy="346" r="28" fill="#dcfce7"/>
  <path d="M182 346 L191 355 L209 337" stroke="#16a34a" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" fill="none"/>
  <text x="195" y="402" text-anchor="middle" font-family="system-ui, sans-serif" font-size="18" font-weight="700" fill="#0f172a">Submitted successfully</text>
  <text x="195" y="428" text-anchor="middle" font-family="system-ui, sans-serif" font-size="13" fill="#64748b">Your annual personal data update is complete.</text>

  <rect x="74" y="460" width="242" height="46" rx="12" fill="#2563eb"/>
  <text x="195" y="488" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="700" fill="#ffffff">OK</text>
</svg>
`);

export const FALLBACK_SCREENS: Record<string, string> = {
  'step-1': STEP_1_SVG,
  'step-2': STEP_2_SVG,
  'step-3': STEP_3_SVG,
  'step-4': STEP_4_SVG,
  'step-5': STEP_5_SVG,
  'step-6': STEP_6_SVG,
};

export function getFallbackScreen(stepId: string, index: number): string {
  if (FALLBACK_SCREENS[stepId]) {
    return FALLBACK_SCREENS[stepId];
  }
  const byIndex = FALLBACK_SCREENS[`step-${index + 1}`];
  if (byIndex) return byIndex;

  return toSvgDataUri(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 390 844" width="390" height="844">
  <rect width="390" height="844" fill="#f1f5f9"/>
  ${STATUS_BAR}
  <rect x="0" y="44" width="390" height="58" fill="#1e3a8a"/>
  <text x="195" y="80" text-anchor="middle" font-family="system-ui, sans-serif" font-size="16" font-weight="700" fill="#ffffff">WingHR · Step ${index + 1}</text>
  <rect x="32" y="280" width="326" height="180" rx="16" fill="#ffffff" stroke="#cbd5e1" stroke-dasharray="6 6"/>
  <text x="195" y="364" text-anchor="middle" font-family="system-ui, sans-serif" font-size="15" font-weight="600" fill="#475569">Upload Screenshot</text>
  <text x="195" y="392" text-anchor="middle" font-family="system-ui, sans-serif" font-size="12" fill="#94a3b8">Drop an image here in Edit Mode</text>
</svg>
  `);
}
