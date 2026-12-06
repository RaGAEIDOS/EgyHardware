import type {
  BuildAssessment,
  BuildPart,
  BuildSelection,
  BuilderSlot,
  CheckStatus,
  CompatibilityCheck,
} from './types';
import { SLOT_META } from './types';

const FORM_FACTORS = ['ITX', 'mATX', 'ATX', 'E-ATX'] as const;
export type FormFactor = (typeof FORM_FACTORS)[number];

const CASE_FORM_FACTORS: Record<FormFactor, FormFactor[]> = {
  ITX: ['ITX'],
  mATX: ['mATX', 'ITX'],
  ATX: ['ATX', 'mATX', 'ITX'],
  'E-ATX': ['E-ATX', 'ATX', 'mATX', 'ITX'],
};

function partText(part: BuildPart): string {
  return [part.title, part.name, part.specs, part.brand, part.model]
    .filter(Boolean)
    .join(' ')
    .replace(/[®™©]/g, ' ')
    .toUpperCase();
}

export function normalizeSocket(value: string | null | undefined): string | null {
  if (!value) return null;
  const compact = value.toUpperCase().replace(/\s+/g, '');
  const match = compact.match(/^(AM5|AM4|AM3\+|LGA(?:1700|1851|1200|1151|1150|1155|1156|2011|2066)|STR4|STRX4|TR4|FM2\+?)$/);
  if (match) return match[1];
  const embedded = compact.match(/(AM5|AM4|AM3\+|LGA(?:1700|1851|1200|1151|1150|1155|1156|2011|2066))/);
  return embedded ? embedded[1] : null;
}

export function normalizeRamType(value: string | null | undefined): string | null {
  if (!value) return null;
  const match = value.toUpperCase().match(/DDR\s?([1-5])/);
  return match ? `DDR${match[1]}` : null;
}

export function normalizeFormFactor(value: string | null | undefined): FormFactor | null {
  if (!value) return null;
  const text = value.toUpperCase();
  if (/E-?ATX/.test(text)) return 'E-ATX';
  if (/MICRO[\s-]?ATX|M[\s-]?ATX|MATX/.test(text)) return 'mATX';
  if (/MINI[\s-]?ITX|\bITX\b/.test(text)) return 'ITX';
  if (/\bATX\b/.test(text)) return 'ATX';
  return null;
}

export function inferCpuSocket(part: BuildPart | null | undefined): string | null {
  if (!part) return null;
  const explicit = normalizeSocket(part.socket);
  if (explicit) return explicit;
  const text = partText(part);

  const direct = text.match(/\b(AM5|AM4|AM3\+?|LGA\s?-?\s?(?:1700|1851|1200|1151|1150|1155|1156|2011|2066))\b/);
  if (direct) return normalizeSocket(direct[1]);

  if (/\bCORE\s*ULTRA\s*[3579]\s*\d{3}/.test(text)) return 'LGA1851';
  if (/\bCORE\s*ULTRA\s*[3579]\b[^\d]{0,25}\d{3}/.test(text)) return 'LGA1851';

  const ryzen = text.match(/\bRYZEN\s*(?:[3579]\s*)?(?:PRO\s*)?(\d{4})/);
  if (ryzen) {
    const series = ryzen[1][0];
    if (series === '1' || series === '2' || series === '3' || series === '4' || series === '5') return 'AM4';
    if (series === '7' || series === '8' || series === '9') return 'AM5';
  }

  const intelGen = text.match(/\bI[3579]\s*(\d{1,2})(?:ST|ND|RD|TH)\s*GEN\b/);
  if (intelGen) return socketForIntelGeneration(Number(intelGen[1]));

  const intel = text.match(/\bI[3579][-\s]?(\d{4,5})[A-Z]*\b/);
  if (intel) {
    const digits = intel[1];
    const generation = digits.length >= 5 ? Number(digits.slice(0, 2)) : Number(digits[0]);
    return socketForIntelGeneration(generation);
  }

  // "i5 processor 14400" — the model is separated from the tier by a word.
  const intelLoose = text.match(/\bI[3579]\b[^\d]{0,25}(\d{4,5})\b/);
  if (intelLoose) {
    const digits = intelLoose[1];
    const generation = digits.length >= 5 ? Number(digits.slice(0, 2)) : Number(digits[0]);
    return socketForIntelGeneration(generation);
  }

  if (/\bFX[-\s]?\d{4}\b/.test(text)) return 'AM3+';
  return null;
}

function socketForIntelGeneration(generation: number): string | null {
  if (!Number.isFinite(generation) || generation < 2) return null;
  if (generation >= 12) return 'LGA1700';
  if (generation === 10 || generation === 11) return 'LGA1200';
  if (generation >= 6) return 'LGA1151';
  if (generation >= 4) return 'LGA1150';
  return 'LGA1155';
}

export function inferMotherboardSocket(part: BuildPart | null | undefined): string | null {
  if (!part) return null;
  const explicit = normalizeSocket(part.socket);
  if (explicit) return explicit;
  const text = partText(part);

  if (/\bAM5\b/.test(text)) return 'AM5';
  if (/\bAM4\b/.test(text)) return 'AM4';
  if (/\bLGA\s?-?\s?(?:1700|1851|1200|1151|1150|1155|1156|2011|2066)\b/.test(text)) {
    return normalizeSocket(text.match(/\bLGA\s?-?\s?(?:1700|1851|1200|1151|1150|1155|1156|2011|2066)\b/)?.[0]);
  }

  const chipsets: Array<[RegExp, string]> = [
    [/\b(?:X870E?|X670E?|B850|B840|B650E?|A620)\b/, 'AM5'],
    [/\b(?:X570|B550|A520|X470|B450|X370|B350|A320)\b/, 'AM4'],
    [/\b(?:Z890|B860|H810)\b/, 'LGA1851'],
    [/\b(?:Z790|Z690|H770|B760|B660|H610)\b/, 'LGA1700'],
    [/\b(?:Z590|H570|B560|H510|Z490|H470|B460|H410)\b/, 'LGA1200'],
    [/\b(?:Z390|Z370|H370|B365|B360|H310|Z270|H270|B250|Z170|H170|B150|H110)\b/, 'LGA1151'],
    [/\b(?:Z97|H97|Z87|H87|B85|H81)\b/, 'LGA1150'],
    [/\b(?:Z77|Z75|H77|B75|H61|H67|P67|Z68)\b/, 'LGA1155'],
  ];
  for (const [pattern, socket] of chipsets) {
    if (pattern.test(text)) return socket;
  }
  return null;
}

export function inferMotherboardRam(part: BuildPart | null | undefined): string | null {
  if (!part) return null;
  const explicit = normalizeRamType(part.ramType);
  if (explicit) return explicit;
  const text = partText(part);
  const direct = text.match(/\bDDR\s?([345])\b/);
  if (direct) return `DDR${direct[1]}`;
  const socket = inferMotherboardSocket(part);
  if (socket === 'AM5' || socket === 'LGA1851') return 'DDR5';
  if (socket === 'AM4' || socket === 'LGA1200' || socket === 'LGA1151') return 'DDR4';
  if (socket === 'LGA1155' || socket === 'LGA1150') return 'DDR3';
  return null;
}

export function inferRamType(part: BuildPart | null | undefined): string | null {
  if (!part) return null;
  return normalizeRamType(part.ramType ?? part.title) ?? normalizeRamType(part.specs);
}

export function inferMotherboardFormFactor(part: BuildPart | null | undefined): FormFactor | null {
  if (!part) return null;
  const explicit = normalizeFormFactor(part.formFactor);
  if (explicit) return explicit;
  const text = partText(part);
  const direct = normalizeFormFactor(text);
  if (direct) return direct;
  // B550M, B760M, A520M… are micro-ATX boards, even when the listing omits it.
  if (/\b(?:A320|A520|A620|B350|B450|B550|B650E?|B660|B760|B840|B850|B860|X670E?|X870E?|H610|H770)M\b/.test(text)) {
    return 'mATX';
  }
  // B650I, B760I, X670E-I… are mini-ITX boards.
  if (/\b(?:A620|B650E?|B760|B860|B850|X670E?|X870E?|Z790|Z890|B660|H610)[\s-]?I\b/.test(text)) {
    return 'ITX';
  }
  // Any other desktop chipset without an M/I suffix is a standard ATX board.
  if (/\b(?:A320|A520|A620|B350|B450|B550|B650E?|B660|B760|B840|B850|B860|X370|X470|X570|X670E?|X870E?|H610|H770|B250|B360|B460|B560|Z370|Z390|Z490|Z590|Z690|Z790|Z890|H110|H310|H410|H510)\b/.test(text)) {
    return 'ATX';
  }
  return null;
}

export function inferCaseSupport(part: BuildPart | null | undefined): FormFactor[] {
  if (!part) return [];
  if (part.supportedFormFactors.length > 0) {
    return part.supportedFormFactors.filter((value): value is FormFactor => FORM_FACTORS.includes(value as FormFactor));
  }
  const explicit = normalizeFormFactor(part.formFactor);
  if (explicit) return CASE_FORM_FACTORS[explicit];
  const text = partText(part);
  if (/E-?ATX|FULL[\s-]?TOWER/.test(text)) return CASE_FORM_FACTORS['E-ATX'];
  if (/MICRO[\s-]?ATX|M[\s-]?ATX|MATX|MICRO[\s-]?TOWER/.test(text)) return CASE_FORM_FACTORS.mATX;
  if (/MINI[\s-]?ITX|\bITX\b/.test(text)) return CASE_FORM_FACTORS.ITX;
  if (/\bATX\b|MID[\s-]?TOWER/.test(text)) return CASE_FORM_FACTORS.ATX;
  if (/\bMINI\b/.test(text)) return CASE_FORM_FACTORS.mATX;
  if (/VISION[\s-]?M\b|O11.*-M\b/.test(text)) return CASE_FORM_FACTORS.mATX;
  // Most generic "PC case" listings are mid-tower ATX; compact models say Mini/Micro.
  if (/PC\s*CASE|GAMING\s*CASE|CRYSTAL\s*STORM/.test(text)) return CASE_FORM_FACTORS.ATX;
  if (/\bTOWER\b/.test(text)) return CASE_FORM_FACTORS.ATX;
  return [];
}

export function inferCoolerSockets(part: BuildPart | null | undefined): string[] {
  if (!part) return [];
  if (part.supportedSockets.length > 0) {
    return part.supportedSockets.map((socket) => normalizeSocket(socket)).filter((socket): socket is string => Boolean(socket));
  }
  const text = partText(part);
  const sockets = new Set<string>();
  for (const match of text.matchAll(/\b(AM5|AM4|AM3\+?|LGA\s?-?\s?(?:1700|1851|1200|1151|1150|1155|1156|2011|2066))\b/g)) {
    const socket = normalizeSocket(match[1]);
    if (socket) sockets.add(socket);
  }
  if (/115X|1150\/1151\/1155/.test(text)) {
    sockets.add('LGA1150');
    sockets.add('LGA1151');
    sockets.add('LGA1155');
  }
  return [...sockets];
}

export function inferPsuWattage(part: BuildPart | null | undefined): number | null {
  if (!part) return null;
  if (part.wattage && part.wattage >= 100) return part.wattage;
  const text = partText(part);
  const watt = text.match(/\b(\d{3,4})\s?(?:W|WATT|WATTS|واط)\b/);
  if (watt) return Number.parseInt(watt[1], 10);

  const modelPatterns = [
    /\bP(\d{3})(?:B|GM|G|M)?\b/,
    /\bCV(\d{3})\b/,
    /\bGE[-\s]?(\d{3})\b/,
    /\bGP(\d{3})\b/,
    /\bSR[-\s]?(\d{3})B?\b/,
    /X[-\s]?POWER\s*(\d{3})/,
  ];
  for (const pattern of modelPatterns) {
    const match = text.match(pattern);
    if (match) {
      const value = Number.parseInt(match[1], 10);
      if (value >= 200 && value <= 2000) return value;
    }
  }
  return null;
}

export function inferCpuPower(part: BuildPart | null | undefined): number | null {
  if (!part) return null;
  const text = partText(part);
  if (/RYZEN\s*9/.test(text)) return 170;
  if (/RYZEN\s*7/.test(text)) {
    if (/7800X3D|9800X3D|9700X|7700\b|7600\b/.test(text)) return 120;
    return 125;
  }
  if (/RYZEN\s*5/.test(text)) {
    if (/5600|5500|7500|7600|9600|8500|8400|8600|3400G|3600|4650G/.test(text)) return 65;
    return 95;
  }
  if (/CORE\s*ULTRA\s*9/.test(text)) return 150;
  if (/CORE\s*ULTRA\s*[57]/.test(text)) return 125;
  if (/\bI9\b/.test(text)) return 150;
  if (/\bI7\b/.test(text)) return 125;
  if (/\bI5\b/.test(text)) return 95;
  if (/\bI3\b/.test(text)) return 65;
  return null;
}

/** Boxed/MPK CPUs and "TRAY + FAN" bundles ship with a stock cooler. */
export function cpuIncludesCooler(part: BuildPart | null | undefined): boolean {
  if (!part) return false;
  const text = partText(part);
  if (/TRAY\s*(?:VERSION)?\s*\+\s*(?:FAN|COOLER)/.test(text) || /TRAY\s*\+\s*FAN/.test(text)) return true;
  if (/\bTRAY\b/.test(text)) return false;
  return /\bBOX\b|\bMPK\b|STOCK\s*COOLER|WITH\s*(?:FAN|COOLER)/.test(text);
}

const GPU_POWER: Array<[RegExp, number]> = [
  [/\bRTX\s*5090\b/, 575],
  [/\bRTX\s*5080\b/, 360],
  [/\bRTX\s*5070\s*TI\b/, 300],
  [/\bRTX\s*5070\b/, 250],
  [/\bRTX\s*5060\s*TI\b/, 180],
  [/\bRTX\s*5060\b/, 145],
  [/\bRTX\s*5050\b/, 130],
  [/\bRTX\s*4090\b/, 450],
  [/\bRTX\s*4080\b/, 320],
  [/\bRTX\s*4070\s*TI\b/, 285],
  [/\bRTX\s*4070\b/, 200],
  [/\bRTX\s*4060\s*TI\b/, 160],
  [/\bRTX\s*4060\b/, 115],
  [/\bRTX\s*3090\b/, 350],
  [/\bRTX\s*3080\s*TI\b/, 350],
  [/\bRTX\s*3080\b/, 320],
  [/\bRTX\s*3070\s*TI\b/, 290],
  [/\bRTX\s*3070\b/, 220],
  [/\bRTX\s*3060\s*TI\b/, 200],
  [/\bRTX\s*3060\b/, 170],
  [/\bRTX\s*3050\b/, 130],
  [/\bRTX\s*2080\s*TI\b/, 260],
  [/\bRTX\s*2080\s*SUPER\b/, 250],
  [/\bRTX\s*2080\b/, 225],
  [/\bRTX\s*2070\s*SUPER\b/, 215],
  [/\bRTX\s*2070\b/, 185],
  [/\bRTX\s*2060\s*SUPER\b/, 175],
  [/\bRTX\s*2060\b/, 160],
  [/\bGTX\s*1660\s*TI\b/, 120],
  [/\bGTX\s*1660\s*SUPER\b/, 120],
  [/\bGTX\s*1660\b/, 120],
  [/\bGTX\s*1650\s*SUPER\b/, 100],
  [/\bGTX\s*1650\b/, 75],
  [/\bGTX\s*1080\s*TI\b/, 250],
  [/\bGTX\s*1080\b/, 180],
  [/\bGTX\s*1070\s*TI\b/, 180],
  [/\bGTX\s*1070\b/, 150],
  [/\bGTX\s*1060\b/, 120],
  [/\bGTX\s*1050\s*TI\b/, 75],
  [/\bGTX\s*1050\b/, 75],
  [/\bGTX\s*980\s*TI\b/, 250],
  [/\bGTX\s*980\b/, 165],
  [/\bGTX\s*970\b/, 145],
  [/\bGTX\s*960\b/, 120],
  [/\bGTX\s*950\b/, 90],
  [/\bGTX\s*780\s*TI\b/, 250],
  [/\bGTX\s*780\b/, 250],
  [/\bGTX\s*770\b/, 230],
  [/\bGTX\s*760\b/, 170],
  [/\bGTX\s*750\s*TI\b/, 60],
  [/\bGTX\s*750\b/, 55],
  [/\bGTX\s*660\b/, 140],
  [/\bGT\s*1030\b/, 30],
  [/\bGT\s*730\b/, 25],
  [/\bGT\s*710\b/, 19],
  [/\bRX\s*7900\s*XTX\b/, 355],
  [/\bRX\s*7900\s*XT\b/, 315],
  [/\bRX\s*7800\s*XT\b/, 263],
  [/\bRX\s*7700\s*XT\b/, 245],
  [/\bRX\s*7600\b/, 165],
  [/\bRX\s*6950\s*XT\b/, 335],
  [/\bRX\s*6900\s*XT\b/, 300],
  [/\bRX\s*6800\s*XT\b/, 300],
  [/\bRX\s*6800\b/, 250],
  [/\bRX\s*6750\s*XT\b/, 250],
  [/\bRX\s*6700\s*XT\b/, 230],
  [/\bRX\s*6700\b/, 175],
  [/\bRX\s*6650\s*XT\b/, 180],
  [/\bRX\s*6600\s*XT\b/, 160],
  [/\bRX\s*6600\b/, 132],
  [/\bRX\s*5700\s*XT\b/, 225],
  [/\bRX\s*5700\b/, 180],
  [/\bRX\s*5600\s*XT\b/, 150],
  [/\bRX\s*5500\s*XT\b/, 130],
  [/\bRX\s*580\b/, 185],
  [/\bRX\s*570\b/, 150],
  [/\bRX\s*560\b/, 80],
  [/\bRX\s*470\b/, 120],
  [/\bQUADRO\s*P600\b/, 40],
  [/\bQUADRO\s*M2000\b/, 45],
  [/\bQUADRO\b/, 75],
  [/\bHD\s*8570\b/, 50],
  [/\bHD\s*7660D\b/, 65],
];

export function inferGpuPower(part: BuildPart | null | undefined): number | null {
  if (!part) return null;
  if (part.powerDraw && part.powerDraw > 0) return part.powerDraw;
  const text = partText(part);
  for (const [pattern, watts] of GPU_POWER) {
    if (pattern.test(text)) return watts;
  }
  return null;
}

export function estimatePower(selection: BuildSelection): number {  const cpu = inferCpuPower(selection.cpu);
  const gpu = inferGpuPower(selection.gpu);
  const parts = Object.values(selection).filter(Boolean).length;
  if (parts === 0) return 0;
  return Math.round(
    75 +
      (cpu ?? 95) +
      (selection.gpu ? (gpu ?? 150) : 0) +
      (selection.ssd ? 5 : 0) +
      (selection.hdd ? 10 : 0) +
      (selection.cooling ? 10 : 0) +
      (selection.monitor ? 30 : 0),
  );
}

export function recommendedPsuFor(estimatedPower: number): number {
  if (estimatedPower <= 0) return 0;
  return Math.max(450, Math.ceil((estimatedPower * 1.35) / 50) * 50);
}

function check(
  id: CompatibilityCheck['id'],
  status: CheckStatus,
  messageKey: string | null = null,
): CompatibilityCheck {
  return { id, status, messageKey };
}

export function assessBuild(selection: BuildSelection): BuildAssessment {
  const parts = Object.values(selection).filter((part): part is BuildPart => Boolean(part));
  const totalEgp = parts.reduce((sum, part) => sum + part.priceEgp, 0);
  const estimatedPower = estimatePower(selection);
  const recommendedPsu = recommendedPsuFor(estimatedPower);
  const missing = (Object.keys(SLOT_META) as BuilderSlot[]).filter(
    (slot) => SLOT_META[slot].required && !selection[slot],
  );

  const checks: CompatibilityCheck[] = [];

  const cpuSocket = inferCpuSocket(selection.cpu);
  const boardSocket = inferMotherboardSocket(selection.motherboard);
  if (!selection.cpu || !selection.motherboard) {
    checks.push(check('socket', 'unknown', 'builder.socketUnknown'));
  } else if (cpuSocket && boardSocket) {
    checks.push(
      cpuSocket === boardSocket
        ? check('socket', 'ok')
        : check('socket', 'error', 'builder.socketMismatch'),
    );
  } else {
    checks.push(check('socket', 'unknown', 'builder.socketUnknown'));
  }

  const boardRam = inferMotherboardRam(selection.motherboard);
  const ramType = inferRamType(selection.ram);
  if (!selection.motherboard || !selection.ram) {
    checks.push(check('ram', 'unknown', 'builder.ramUnknown'));
  } else if (boardRam && ramType) {
    checks.push(boardRam === ramType ? check('ram', 'ok') : check('ram', 'error', 'builder.ramMismatch'));
  } else {
    checks.push(check('ram', 'unknown', 'builder.ramUnknown'));
  }

  const psuWattage = inferPsuWattage(selection.psu);
  if (!selection.psu) {
    checks.push(check('psu', 'unknown', 'builder.needPsu'));
  } else if (!psuWattage) {
    checks.push(check('psu', 'unknown', 'builder.psuUnknown'));
  } else if (psuWattage < estimatedPower) {
    checks.push(check('psu', 'error', 'builder.psuLow'));
  } else if (psuWattage < recommendedPsu) {
    checks.push(check('psu', 'warning', 'builder.psuWarning'));
  } else {
    checks.push(check('psu', 'ok'));
  }

  const boardForm = inferMotherboardFormFactor(selection.motherboard);
  const caseSupport = inferCaseSupport(selection.case);
  if (!selection.motherboard || !selection.case) {
    checks.push(check('case', 'unknown', 'builder.caseUnknown'));
  } else if (boardForm && caseSupport.length > 0) {
    checks.push(
      caseSupport.includes(boardForm) ? check('case', 'ok') : check('case', 'error', 'builder.caseMismatch'),
    );
  } else {
    checks.push(check('case', 'unknown', 'builder.caseUnknown'));
  }

  const coolerSockets = inferCoolerSockets(selection.cooling);
  if (!selection.cooling) {
    if (!selection.cpu) {
      checks.push(check('cooler', 'unknown', 'builder.coolerUnknown'));
    } else if (cpuIncludesCooler(selection.cpu)) {
      checks.push(check('cooler', 'ok'));
    } else {
      checks.push(check('cooler', 'warning', 'builder.coolerMissing'));
    }
  } else if (!selection.cpu) {
    checks.push(check('cooler', 'unknown', 'builder.coolerUnknown'));
  } else if (coolerSockets.length === 0 || !cpuSocket) {
    checks.push(check('cooler', 'warning', 'builder.coolerUnknown'));
  } else {
    checks.push(
      coolerSockets.includes(cpuSocket) ? check('cooler', 'ok') : check('cooler', 'error', 'builder.coolerMismatch'),
    );
  }

  if (!selection.gpu) {
    checks.push(check('gpu', 'ok'));
  } else {
    const gpuPower = inferGpuPower(selection.gpu);
    checks.push(gpuPower ? check('gpu', 'ok', 'builder.gpuPower') : check('gpu', 'warning', 'builder.gpuUnknown'));
  }

  const hasError = checks.some((entry) => entry.status === 'error');
  const hasWarning = checks.some((entry) => entry.status === 'warning' || entry.status === 'unknown');
  const score = parts.length === 0 ? 'empty' : hasError ? 'incompatible' : missing.length > 0 || hasWarning ? 'warning' : 'compatible';

  return { totalEgp, estimatedPower, recommendedPsu, checks, missing, score };
}

const SLOT_CHECKS: Record<BuilderSlot, Array<CompatibilityCheck['id']>> = {
  cpu: ['socket', 'cooler', 'psu'],
  motherboard: ['socket', 'ram', 'case', 'psu'],
  ram: ['ram', 'psu'],
  gpu: ['gpu', 'psu'],
  ssd: ['psu'],
  hdd: ['psu'],
  psu: ['psu'],
  case: ['case'],
  cooling: ['cooler', 'psu'],
  monitor: [],
};

/** Whether a candidate part introduces a hard error in its own slot checks. */
export function partFitsBuild(selection: BuildSelection, slot: BuilderSlot, part: BuildPart): boolean {
  const ids = SLOT_CHECKS[slot];
  if (ids.length === 0) return true;
  const assessment = assessBuild({ ...selection, [slot]: part });
  return assessment.checks.filter((entry) => ids.includes(entry.id)).every((entry) => entry.status !== 'error');
}

export { CASE_FORM_FACTORS };
