import { DEFAULT_LAUNCH_TARGET_NAME, sanitizeLaunchTargetName } from './unifiedServerCore';

export const PUBLIC_SAFETY_SCANNER_VERSION = '1.0.0';

export type SafetyEquipmentCategory =
  | 'speed-traffic'
  | 'optical-surveillance'
  | 'radio-comms'
  | 'sensors-specialized';

export type SafetyLogKind = 'sighting' | 'frequency' | 'stream' | 'note';

export type RadioEncryptionType = 'open-analog' | 'digital-p25' | 'mixed-encrypted' | 'not-audio';

export interface PublicSafetyResourceLink {
  id: string;
  name: string;
  description: string;
  url: string;
  badge: string;
}

export interface PublicSafetyBandChannel {
  id: string;
  code: string;
  name: string;
  freqLabel: string;
  bandGroup: string;
  modulation: string;
  encryption: RadioEncryptionType;
  usage: string;
  regionHint: string;
  rxHardware: string;
}

export interface LawEnforcementEquipmentSpec {
  id: string;
  name: string;
  category: SafetyEquipmentCategory;
  spectrumOrSensor: string;
  typicalSignature: string;
  realDetectionMethod: string;
  browserDetectable: false;
  browserStatusLabel: string;
  encryptionOrStatus: string;
  identificationTips: string;
  legalNote: string;
}

export interface PublicSafetyLogEntry {
  id: string;
  kind: SafetyLogKind;
  title: string;
  equipmentId: string | null;
  equipmentName: string | null;
  frequencyLabel: string;
  locationLabel: string;
  notes: string;
  timestamp: string;
}

export interface PublicSafetyScannerState {
  activeBandId: string;
  heldBandIds: string[];
  mutedAudio: boolean;
  squelchLevel: number;
  customStreamLabel: string;
  customStreamUrl: string;
  lastScanNote: string;
  logs: PublicSafetyLogEntry[];
}

export interface PublicSafetyScannerSnapshot {
  appName: string;
  version: string;
  targetName: string;
  activeBand: PublicSafetyBandChannel;
  bands: readonly PublicSafetyBandChannel[];
  heldBandIds: string[];
  mutedAudio: boolean;
  squelchLevel: number;
  customStreamLabel: string;
  customStreamUrl: string;
  lastScanNote: string;
  resources: readonly PublicSafetyResourceLink[];
  equipmentCatalog: readonly LawEnforcementEquipmentSpec[];
  equipmentCounts: {
    total: number;
    speedTraffic: number;
    opticalSurveillance: number;
    radioComms: number;
    sensorsSpecialized: number;
  };
  logs: PublicSafetyLogEntry[];
  logCount: number;
  hardwareBoundaryNote: string;
}

export const HARDWARE_BOUNDARY_NOTE =
  'Web browsers cannot physically tune RF police bands, decrypt P25/FirstNet traffic, or detect nearby radar, LIDAR, ALPR cameras, or officer equipment. Use the verified public stream directories below, paste a public Icecast/MP3 stream URL into the audio deck, or pair dedicated external hardware (RTL-SDR, P25 trunking scanner, or commercial radar detector) and log verified findings here.';

export const PUBLIC_SAFETY_RESOURCES: readonly PublicSafetyResourceLink[] = [
  {
    id: 'res-broadcastify',
    name: 'Broadcastify Live Audio',
    description: 'Search legal, volunteer-hosted public-safety radio streams by state, county, or agency.',
    url: 'https://www.broadcastify.com/listen/',
    badge: 'Live Audio',
  },
  {
    id: 'res-radioreference',
    name: 'RadioReference Database',
    description: 'Look up verified US police, fire, EMS frequencies, talkgroups, and P25 trunking systems.',
    url: 'https://www.radioreference.com/db/',
    badge: 'Frequencies',
  },
  {
    id: 'res-openmhz',
    name: 'OpenMHz Trunked Calls',
    description: 'Public archive and live stream index for open P25/trunked municipal radio systems.',
    url: 'https://openmhz.com/systems',
    badge: 'P25 Archive',
  },
  {
    id: 'res-fcc-uls',
    name: 'FCC ULS License Search',
    description: 'Official FCC database of licensed municipal, county, and state public-safety transmitters.',
    url: 'https://wireless2.fcc.gov/UlsApp/UlsSearch/searchLicense.jsp',
    badge: 'FCC Official',
  },
  {
    id: 'res-scannerradio',
    name: 'Scanner Radio App',
    description: 'Mobile app for background listening and dispatch alerts from Broadcastify public feeds.',
    url: 'https://scannerradio.app/',
    badge: 'Mobile App',
  },
];

export const PUBLIC_SAFETY_BANDS: readonly PublicSafetyBandChannel[] = [
  {
    id: 'ps-vhf-hi',
    code: 'VHF-PS',
    name: 'VHF High Public Safety',
    freqLabel: '150.000 – 174.000 MHz',
    bandGroup: 'VHF High',
    modulation: 'FM Narrowband / P25',
    encryption: 'open-analog',
    usage: 'Rural sheriff, county fire, EMS paging, and mutual aid (VLAW31 155.475 MHz).',
    regionHint: 'US Nationwide (FCC Part 90)',
    rxHardware: 'Analog scanner or RTL-SDR',
  },
  {
    id: 'ps-vlaw31',
    code: 'VLAW31',
    name: 'National Law Mutual Aid (VHF)',
    freqLabel: '155.4750 MHz',
    bandGroup: 'VHF Interop',
    modulation: 'NFM (CSQ / 156.7 Hz PL)',
    encryption: 'open-analog',
    usage: 'Standard VHF law enforcement interagency interoperability channel.',
    regionHint: 'US Nationwide',
    rxHardware: 'Analog scanner or VHF receiver',
  },
  {
    id: 'ps-noaa',
    code: 'NOAA-WX',
    name: 'NOAA Weather & Hazard Alerts',
    freqLabel: '162.400 – 162.550 MHz',
    bandGroup: 'VHF Weather',
    modulation: 'FM / SAME Alert Tone',
    encryption: 'open-analog',
    usage: 'Continuous public weather, civil emergency, and hazardous warning broadcasts.',
    regionHint: 'US Nationwide',
    rxHardware: 'Any VHF weather radio / SDR',
  },
  {
    id: 'ps-uhf-ps',
    code: 'UHF-PS',
    name: 'UHF Municipal Public Safety',
    freqLabel: '450.000 – 470.000 MHz',
    bandGroup: 'UHF',
    modulation: 'NFM / DMR / P25',
    encryption: 'digital-p25',
    usage: 'Metro police, transit, public works, and regional repeater outputs.',
    regionHint: 'US Metro Areas (FCC Part 90)',
    rxHardware: 'Digital P25/DMR scanner or SDR',
  },
  {
    id: 'ps-ulaw40',
    code: 'ULAW40',
    name: 'National Law Mutual Aid (UHF)',
    freqLabel: '453.2125 MHz',
    bandGroup: 'UHF Interop',
    modulation: 'NFM (156.7 Hz PL)',
    encryption: 'open-analog',
    usage: 'Standard UHF interagency law enforcement mutual aid calling channel.',
    regionHint: 'US Nationwide',
    rxHardware: 'Analog scanner or UHF receiver',
  },
  {
    id: 'ps-gmrs-ovlp',
    code: 'GMRS-TX',
    name: 'GMRS / Talkie Radio Bridge',
    freqLabel: '462.5625 – 462.7250 MHz',
    bandGroup: 'UHF Personal',
    modulation: 'FM (Licensed GMRS)',
    encryption: 'open-analog',
    usage: 'Civilian GMRS overlap with Talkie Radio channel markers; NOT police dispatch.',
    regionHint: 'US FCC Part 95E',
    rxHardware: 'GMRS radio or UHF scanner',
  },
  {
    id: 'ps-firstnet',
    code: 'FN-B14',
    name: 'FirstNet Public Safety LTE (Band 14)',
    freqLabel: '758–768 / 788–798 MHz',
    bandGroup: '700 MHz LTE',
    modulation: '4G LTE / 5G Encrypted',
    encryption: 'not-audio',
    usage: 'First-responder broadband data, MDTs, body-cam uploads, and priority voice.',
    regionHint: 'US Nationwide (FirstNet)',
    rxHardware: 'Encrypted cellular — not scannable by audio scanners',
  },
  {
    id: 'ps-700-p25',
    code: '700-P25',
    name: '700 MHz P25 Public Safety Trunked',
    freqLabel: '769.000 – 775.000 MHz',
    bandGroup: '700 MHz',
    modulation: 'P25 Phase I / II (TDMA)',
    encryption: 'mixed-encrypted',
    usage: 'Modern city/statewide trunked police and fire systems (e.g., regional Austin/TX systems).',
    regionHint: 'US Metro & State Systems',
    rxHardware: 'P25 Phase II simulcast scanner (e.g., SDS100/200)',
  },
  {
    id: 'ps-8call90',
    code: '8CALL90',
    name: '800 MHz National Calling (NPSPAC)',
    freqLabel: '851.0125 MHz',
    bandGroup: '800 MHz Interop',
    modulation: 'FM (156.7 Hz PL)',
    encryption: 'open-analog',
    usage: 'Nationwide 800 MHz mutual aid calling channel for multi-agency incidents.',
    regionHint: 'US Nationwide',
    rxHardware: '800 MHz capable scanner or SDR',
  },
  {
    id: 'ps-800-trunk',
    code: '800-TRK',
    name: '800 MHz Metro Trunked Dispatch',
    freqLabel: '851.000 – 861.000 MHz',
    bandGroup: '800 MHz',
    modulation: 'P25 / Analog Trunked',
    encryption: 'mixed-encrypted',
    usage: 'Primary metro police dispatch; many agencies encrypt sensitive tactical talkgroups.',
    regionHint: 'US Urban & County Systems',
    rxHardware: 'Digital trunking scanner or Broadcastify feed',
  },
  {
    id: 'ps-air-guard',
    code: 'AIR-GRD',
    name: 'VHF Aviation Emergency Guard',
    freqLabel: '121.5000 MHz',
    bandGroup: 'Airband AM',
    modulation: 'AM Voice',
    encryption: 'open-analog',
    usage: 'Civil aviation distress, intercept alerts, and search-and-rescue coordination.',
    regionHint: 'International',
    rxHardware: 'Airband AM scanner or SDR',
  },
  {
    id: 'ps-mar-16',
    code: 'MAR-16',
    name: 'Marine VHF Distress & Safety',
    freqLabel: '156.8000 MHz',
    bandGroup: 'Marine VHF',
    modulation: 'FM Voice',
    encryption: 'open-analog',
    usage: 'Coast Guard, harbor patrol, and maritime safety distress channel.',
    regionHint: 'Coastal & Inland Waterways',
    rxHardware: 'Marine VHF radio or scanner',
  },
];

export const LE_EQUIPMENT_CATALOG: readonly LawEnforcementEquipmentSpec[] = [
  {
    id: 'eq-radar-x',
    name: 'X-Band Traffic Radar',
    category: 'speed-traffic',
    spectrumOrSensor: '10.525 GHz (±25 MHz) Microwave',
    typicalSignature: 'Older continuous-wave Doppler emission; shares band with automatic door openers.',
    realDetectionMethod: 'Dedicated X-band automotive radar detector (note: high false-positive rate).',
    browserDetectable: false,
    browserStatusLabel: 'Hardware required',
    encryptionOrStatus: 'Unencrypted passive RF',
    identificationTips: 'Largely retired by most agencies, though still used in some rural jurisdictions and speed signs.',
    legalNote: 'Radar detector legality varies by state/country (restricted in VA, DC, and commercial vehicles nationwide).',
  },
  {
    id: 'eq-radar-k',
    name: 'K-Band Traffic Radar',
    category: 'speed-traffic',
    spectrumOrSensor: '24.150 GHz (±100 MHz) Microwave',
    typicalSignature: 'Wide-beam Doppler signal used in dash-mount units, drones, and speed trailers.',
    realDetectionMethod: 'Commercial radar detector with BSM/blind-spot filtering.',
    browserDetectable: false,
    browserStatusLabel: 'Hardware required',
    encryptionOrStatus: 'Unencrypted passive RF',
    identificationTips: 'Shares 24 GHz spectrum with modern vehicle blind-spot radar sensors.',
    legalNote: 'Check local laws before operating passive radar detection equipment.',
  },
  {
    id: 'eq-radar-ka',
    name: 'Ka-Band Traffic Radar',
    category: 'speed-traffic',
    spectrumOrSensor: '33.400 – 36.000 GHz Super-Wideband',
    typicalSignature: 'Focused Doppler beam (common centers: 33.8, 34.7, 35.5 GHz) used by patrol units.',
    realDetectionMethod: 'Dedicated Ka-band segmented radar detector.',
    browserDetectable: false,
    browserStatusLabel: 'Hardware required',
    encryptionOrStatus: 'Unencrypted passive RF',
    identificationTips: 'Most common US municipal/highway patrol microwave radar band; far fewer false alerts than K-band.',
    legalNote: 'Passive reception only; radar jamming is federally illegal in the US (FCC).',
  },
  {
    id: 'eq-lidar',
    name: 'Police Laser / LIDAR',
    category: 'speed-traffic',
    spectrumOrSensor: '904 nm Near-Infrared Optical Pulse',
    typicalSignature: 'Narrow pencil-beam optical pulse (no RF radiation) targeted at license plate/headlight.',
    realDetectionMethod: 'Dedicated optical LIDAR receiver/detector (short warning time once hit).',
    browserDetectable: false,
    browserStatusLabel: 'Hardware required',
    encryptionOrStatus: 'Line-of-sight optical',
    identificationTips: 'Usually operated from a stationary tripod or shoulder-held gun by an officer with clear sightline.',
    legalNote: 'Laser receiver rules vary; active optical interference may be restricted by state law.',
  },
  {
    id: 'eq-speed-cam',
    name: 'Fixed Speed & Red-Light Cameras',
    category: 'speed-traffic',
    spectrumOrSensor: 'Inductive Loops / Low-Power K-Band / Optical',
    typicalSignature: 'Pole-mounted rectangular camera housings with twin strobe flashes near intersections.',
    realDetectionMethod: 'Public municipal location maps, GPS hazard databases, and visual observation.',
    browserDetectable: false,
    browserStatusLabel: 'Public maps only',
    encryptionOrStatus: 'Fixed municipal infrastructure',
    identificationTips: 'Typically preceded by statutory warning signage and painted white stop-bar sensor strips.',
    legalNote: 'Standard GPS map alerts are widely legal in the US.',
  },
  {
    id: 'eq-speed-trailer',
    name: 'Mobile Speed Feedback Trailers',
    category: 'speed-traffic',
    spectrumOrSensor: '24.125–24.150 GHz K-Band LED Trailer',
    typicalSignature: 'Towable yellow/white solar display sign showing live vehicle speed.',
    realDetectionMethod: 'Visual sightline or K-band radar detector.',
    browserDetectable: false,
    browserStatusLabel: 'Hardware required',
    encryptionOrStatus: 'Unencrypted educational/traffic unit',
    identificationTips: 'Usually unmanned and solar-powered; rarely paired with live citation hardware unless noted.',
    legalNote: 'Public traffic-calming equipment.',
  },
  {
    id: 'eq-alpr',
    name: 'Automated License Plate Readers (ALPR)',
    category: 'optical-surveillance',
    spectrumOrSensor: 'High-Speed IR + Optical Plate Cameras',
    typicalSignature: 'Angled black rectangular pods on trunk lids, lightbars, or solar pole mounts.',
    realDetectionMethod: 'Visual inspection and public transparency registries (e.g., municipal ALPR maps).',
    browserDetectable: false,
    browserStatusLabel: 'Visual / public map',
    encryptionOrStatus: 'Encrypted LTE upload (non-RF emit)',
    identificationTips: 'Often mounted in pairs facing outward at 30–45° on patrol trunks or solar highway poles.',
    legalNote: 'ALPR data retention policies vary by municipality and state.',
  },
  {
    id: 'eq-bwc',
    name: 'Body-Worn Cameras (BWC)',
    category: 'optical-surveillance',
    spectrumOrSensor: 'Optical Video + Mic + Encrypted Docking/LTE',
    typicalSignature: 'Chest-mounted compact camera with small status LED indicator.',
    realDetectionMethod: 'Direct visual observation during public interaction.',
    browserDetectable: false,
    browserStatusLabel: 'Visual only',
    encryptionOrStatus: 'Encrypted storage & cloud upload',
    identificationTips: 'Typically clips centered on the vest; indicator light shifts color between standby and recording.',
    legalNote: 'Standard law enforcement accountability hardware.',
  },
  {
    id: 'eq-dashcam',
    name: 'In-Car Dashcams & Rear Video',
    category: 'optical-surveillance',
    spectrumOrSensor: 'Optical Windshield / Cabin Camera',
    typicalSignature: 'Dual-lens unit mounted behind the rearview mirror and rear-cage cabin camera.',
    realDetectionMethod: 'Visual observation only.',
    browserDetectable: false,
    browserStatusLabel: 'Visual only',
    encryptionOrStatus: 'Encrypted onboard DVR / Wi-Fi offload',
    identificationTips: 'Often triggers automatically when emergency lightbars activate.',
    legalNote: 'Standard patrol vehicle equipment.',
  },
  {
    id: 'eq-cctv',
    name: 'Fixed CCTV / Pole Surveillance Pods',
    category: 'optical-surveillance',
    spectrumOrSensor: 'Optical PTZ / IR Dome Cameras',
    typicalSignature: 'High-pole white or dark weatherproof domes, often with blue flashing marker boxes.',
    realDetectionMethod: 'Visual inspection and public municipal camera maps.',
    browserDetectable: false,
    browserStatusLabel: 'Visual / public map',
    encryptionOrStatus: 'Fiber / Encrypted wireless backhaul',
    identificationTips: 'Commonly mounted at downtown intersections, transit hubs, and public parks.',
    legalNote: 'Public infrastructure.',
  },
  {
    id: 'eq-drone',
    name: 'Law Enforcement Drones (sUAS)',
    category: 'optical-surveillance',
    spectrumOrSensor: '2.4 / 5.8 GHz Control + FAA Remote ID',
    typicalSignature: 'Multi-rotor aircraft emitting FAA Remote ID Bluetooth/Wi-Fi broadcast beacons.',
    realDetectionMethod: 'Visual/audio spotting or dedicated mobile FAA Remote ID receiver app.',
    browserDetectable: false,
    browserStatusLabel: 'App / hardware required',
    encryptionOrStatus: 'Public Remote ID + encrypted video',
    identificationTips: 'US public-safety drones (unless specifically exempted) broadcast standard Remote ID position data.',
    legalNote: 'Do not interfere with or track aircraft unlawfully.',
  },
  {
    id: 'eq-p25',
    name: 'P25 Phase I / II Trunked Radios',
    category: 'radio-comms',
    spectrumOrSensor: '150 / 450 / 700 / 800 MHz Digital TDMA',
    typicalSignature: 'Digital voice trunking channels indexed by control channel & talkgroup IDs.',
    realDetectionMethod: 'P25 digital trunking scanner (e.g., SDS100/200), SDR + OP25/SDRTrunk, or Broadcastify.',
    browserDetectable: false,
    browserStatusLabel: 'Public stream / SDR',
    encryptionOrStatus: 'Open on some agencies; AES-256 on others',
    identificationTips: 'Encrypted talkgroups sound garbled or are skipped automatically by modern scanners.',
    legalNote: 'Listening to unencrypted broadcasts is legal in most areas; decrypting encrypted traffic is illegal (ECPA).',
  },
  {
    id: 'eq-vhf-rep',
    name: 'VHF / UHF Analog Repeaters',
    category: 'radio-comms',
    spectrumOrSensor: '150–174 MHz & 450–470 MHz NFM',
    typicalSignature: 'Fixed tower sites listed in FCC ULS with continuous carrier or periodic CW ID.',
    realDetectionMethod: 'Analog scanner, handheld receiver, SDR, or FCC ULS license lookup.',
    browserDetectable: false,
    browserStatusLabel: 'Public data / SDR',
    encryptionOrStatus: 'Usually unencrypted analog FM',
    identificationTips: 'Frequencies and repeater coordinates are publicly searchable on FCC ULS and RadioReference.',
    legalNote: 'Receive-only listening is broadly permitted; unauthorized transmitting is strictly illegal.',
  },
  {
    id: 'eq-firstnet',
    name: 'FirstNet Band 14 Gateways & Modems',
    category: 'radio-comms',
    spectrumOrSensor: '758–768 / 788–798 MHz LTE Band 14',
    typicalSignature: 'Shark-fin multi-antenna roof array feeding vehicle router for priority broadband.',
    realDetectionMethod: 'Visual vehicle antenna inspection or public network coverage maps.',
    browserDetectable: false,
    browserStatusLabel: 'Encrypted cellular',
    encryptionOrStatus: 'End-to-end encrypted LTE/5G',
    identificationTips: 'Replaces legacy voice-only modems for video, CAD dispatch, and high-reliability data.',
    legalNote: 'Dedicated federal/AT&T public-safety broadband; cannot be intercepted.',
  },
  {
    id: 'eq-mdt',
    name: 'Mobile Data Terminals (MDT) & Wi-Fi',
    category: 'radio-comms',
    spectrumOrSensor: 'Rugged Laptop + Encrypted VPN Cellular',
    typicalSignature: 'Swivel-mounted rugged tablet/laptop positioned between front seats.',
    realDetectionMethod: 'Visual observation only; traffic is encrypted inside agency VPNs.',
    browserDetectable: false,
    browserStatusLabel: 'Visual only',
    encryptionOrStatus: 'CJIS-compliant encrypted VPN',
    identificationTips: 'Used for CAD call sheets, mapping, and records lookup.',
    legalNote: 'Protected government computer system.',
  },
  {
    id: 'eq-thermal',
    name: 'Thermal / FLIR Imaging Systems',
    category: 'sensors-specialized',
    spectrumOrSensor: 'Long-Wave Infrared (8–14 µm) Passive',
    typicalSignature: 'Passive heat-signature imaging; emits zero detectable RF or optical beam.',
    realDetectionMethod: 'Visual identification of helicopter gimbal pods or handheld monocular units.',
    browserDetectable: false,
    browserStatusLabel: 'Passive — undetectable',
    encryptionOrStatus: 'Passive receiver (zero emission)',
    identificationTips: 'Because thermal sensors only receive infrared energy, no electronic detector can alert on them.',
    legalNote: 'Standard search-and-rescue and surveillance optical gear.',
  },
  {
    id: 'eq-acoustic',
    name: 'Acoustic Gunshot Detection Arrays',
    category: 'sensors-specialized',
    spectrumOrSensor: 'Pole-Mounted Multi-Mic Acoustic Sensors',
    typicalSignature: 'Small gray/black rooftop or pole-top microphone clusters linked via cellular.',
    realDetectionMethod: 'Visual spotting and public city contract/deployment records.',
    browserDetectable: false,
    browserStatusLabel: 'Visual / public data',
    encryptionOrStatus: 'Encrypted cellular alert backhaul',
    identificationTips: 'Passive acoustic arrays triangulate impulsive sounds across multiple rooftops.',
    legalNote: 'Municipal safety infrastructure.',
  },
  {
    id: 'eq-biometric',
    name: 'Portable Fingerprint / Biometric Scanners',
    category: 'sensors-specialized',
    spectrumOrSensor: 'Compact Optical/Capacitive Contact Reader',
    typicalSignature: 'Handheld phone-sized attachment used in direct physical contact.',
    realDetectionMethod: 'Direct visual observation during official contact only.',
    browserDetectable: false,
    browserStatusLabel: 'Visual only',
    encryptionOrStatus: 'Encrypted agency query link',
    identificationTips: 'Short-range contact device with no ambient radio emissions.',
    legalNote: 'Used under applicable legal authority and department policy.',
  },
];

export function createInitialPublicSafetyState(): PublicSafetyScannerState {
  return {
    activeBandId: 'ps-700-p25',
    heldBandIds: [],
    mutedAudio: false,
    squelchLevel: 4,
    customStreamLabel: '',
    customStreamUrl: '',
    lastScanNote: 'Ready — browse verified public-safety bands, external live feeds, or log field findings.',
    logs: [],
  };
}

export function sanitizeScannerText(raw: unknown, maxLen: number = 220): string {
  if (typeof raw !== 'string') return '';
  return raw
    .replace(/[\u0000-\u001F\u007F]/g, ' ')
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLen);
}

export function sanitizeBandId(raw: unknown): string {
  if (typeof raw === 'string') {
    const trimmed = raw.trim();
    if (PUBLIC_SAFETY_BANDS.some((b) => b.id === trimmed)) return trimmed;
  }
  return 'ps-700-p25';
}

export function sanitizeEquipmentId(raw: unknown): string | null {
  if (typeof raw !== 'string') return null;
  const trimmed = raw.trim();
  return LE_EQUIPMENT_CATALOG.some((e) => e.id === trimmed) ? trimmed : null;
}

export function sanitizeLogKind(raw: unknown): SafetyLogKind {
  if (raw === 'sighting' || raw === 'frequency' || raw === 'stream' || raw === 'note') {
    return raw;
  }
  return 'note';
}

export function sanitizeCustomStreamUrl(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return '';
    return parsed.toString().slice(0, 500);
  } catch {
    return '';
  }
}

export function sanitizeSquelchLevel(raw: unknown): number {
  const num = Number(raw);
  if (!Number.isFinite(num)) return 4;
  return Math.max(0, Math.min(10, Math.round(num)));
}

export function filterEquipmentCatalog(
  category: SafetyEquipmentCategory | 'all',
  searchQuery: string
): LawEnforcementEquipmentSpec[] {
  const q = searchQuery.trim().toLowerCase();
  return LE_EQUIPMENT_CATALOG.filter((item) => {
    if (category !== 'all' && item.category !== category) return false;
    if (!q) return true;
    const haystack = [
      item.name,
      item.spectrumOrSensor,
      item.typicalSignature,
      item.realDetectionMethod,
      item.identificationTips,
      item.encryptionOrStatus,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(q);
  });
}

export function evaluatePublicSafetySnapshot(options: {
  state: PublicSafetyScannerState;
  targetName?: string;
}): PublicSafetyScannerSnapshot {
  const targetName = sanitizeLaunchTargetName(options.targetName || DEFAULT_LAUNCH_TARGET_NAME);
  const activeBand =
    PUBLIC_SAFETY_BANDS.find((b) => b.id === options.state.activeBandId) ?? PUBLIC_SAFETY_BANDS[0];
  const validBandSet = new Set(PUBLIC_SAFETY_BANDS.map((b) => b.id));
  const heldBandIds = options.state.heldBandIds.filter((id) => validBandSet.has(id));

  const speedTraffic = LE_EQUIPMENT_CATALOG.filter((e) => e.category === 'speed-traffic').length;
  const opticalSurveillance = LE_EQUIPMENT_CATALOG.filter(
    (e) => e.category === 'optical-surveillance'
  ).length;
  const radioComms = LE_EQUIPMENT_CATALOG.filter((e) => e.category === 'radio-comms').length;
  const sensorsSpecialized = LE_EQUIPMENT_CATALOG.filter(
    (e) => e.category === 'sensors-specialized'
  ).length;

  return {
    appName: 'Public Safety Scanner & Equipment Reference',
    version: PUBLIC_SAFETY_SCANNER_VERSION,
    targetName,
    activeBand,
    bands: PUBLIC_SAFETY_BANDS,
    heldBandIds,
    mutedAudio: Boolean(options.state.mutedAudio),
    squelchLevel: sanitizeSquelchLevel(options.state.squelchLevel),
    customStreamLabel: sanitizeScannerText(options.state.customStreamLabel, 80),
    customStreamUrl: sanitizeCustomStreamUrl(options.state.customStreamUrl),
    lastScanNote: sanitizeScannerText(options.state.lastScanNote, 200),
    resources: PUBLIC_SAFETY_RESOURCES,
    equipmentCatalog: LE_EQUIPMENT_CATALOG,
    equipmentCounts: {
      total: LE_EQUIPMENT_CATALOG.length,
      speedTraffic,
      opticalSurveillance,
      radioComms,
      sensorsSpecialized,
    },
    logs: [...options.state.logs].slice(-60),
    logCount: options.state.logs.length,
    hardwareBoundaryNote: HARDWARE_BOUNDARY_NOTE,
  };
}

export function buildPublicSafetyContextLine(snapshot: PublicSafetyScannerSnapshot): string {
  return `PublicSafetyScanner: band=${snapshot.activeBand.code} bands=${snapshot.bands.length} equipmentRef=${snapshot.equipmentCounts.total} logs=${snapshot.logCount} stream=${snapshot.customStreamUrl ? 'configured' : 'none'}.`;
}
