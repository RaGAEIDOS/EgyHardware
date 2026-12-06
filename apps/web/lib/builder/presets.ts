import {
  cpuIncludesCooler,
  estimatePower,
  inferCaseSupport,
  inferCoolerSockets,
  inferCpuSocket,
  inferMotherboardFormFactor,
  inferMotherboardRam,
  inferMotherboardSocket,
  inferPsuWattage,
  recommendedPsuFor,
} from './compatibility';
import type { BuildPart, BuildSelection, BuilderOptions } from './types';

export type PresetKind = 'budget' | 'balanced' | 'performance';

const PRESET_PERCENTILES: Record<PresetKind, { cpu: number; board: number; ram: number; gpu: number; case: number; ssd: number }> = {
  budget: { cpu: 0.1, board: 0.1, ram: 0.1, gpu: 0.1, case: 0.1, ssd: 0.1 },
  balanced: { cpu: 0.55, board: 0.55, ram: 0.55, gpu: 0.55, case: 0.4, ssd: 0.5 },
  performance: { cpu: 0.9, board: 0.85, ram: 0.85, gpu: 0.9, case: 0.7, ssd: 0.85 },
};

const RAM_TARGET_GB: Record<PresetKind, number> = {
  budget: 8,
  balanced: 16,
  performance: 32,
};

const SSD_TARGET_GB: Record<PresetKind, number> = {
  budget: 240,
  balanced: 500,
  performance: 1000,
};

function pickPercentile<T>(items: T[], percentile: number): T | undefined {
  if (items.length === 0) return undefined;
  const index = Math.min(items.length - 1, Math.max(0, Math.round((items.length - 1) * percentile)));
  return items[index];
}

function pickClosestPrice(items: BuildPart[], percentile: number): BuildPart | undefined {
  if (items.length === 0) return undefined;
  const sorted = [...items].sort((a, b) => a.priceEgp - b.priceEgp);
  return pickPercentile(sorted, percentile);
}

function pickCpuAndBoard(options: BuilderOptions, kind: PresetKind): { cpu?: BuildPart; board?: BuildPart } {
  const percentile = PRESET_PERCENTILES[kind];
  const cpus = [...options.cpu].sort((a, b) => a.priceEgp - b.priceEgp);
  if (cpus.length === 0) return {};

  const target = pickPercentile(cpus, percentile.cpu) ?? cpus[0];
  const ordered = [...cpus].sort((a, b) => Math.abs(a.priceEgp - target.priceEgp) - Math.abs(b.priceEgp - target.priceEgp));

  for (const cpu of ordered) {
    const socket = inferCpuSocket(cpu);
    if (!socket) continue;
    const boards = options.motherboard.filter((board) => inferMotherboardSocket(board) === socket);
    if (boards.length === 0) continue;
    const board = pickClosestPrice(boards, percentile.board);
    if (board) return { cpu, board };
  }

  const cpu = cpus[0];
  const socket = inferCpuSocket(cpu);
  const board = options.motherboard.find((entry) => inferMotherboardSocket(entry) === socket);
  return { cpu, board };
}

function pickRam(options: BuilderOptions, board: BuildPart | undefined, kind: PresetKind): BuildPart | undefined {
  const boardRam = inferMotherboardRam(board);
  const target = RAM_TARGET_GB[kind];
  let candidates = options.ram;
  if (boardRam) candidates = candidates.filter((part) => part.ramType === boardRam);
  const withCapacity = candidates.filter((part) => (part.capacityGb ?? 0) >= target);
  const pool = withCapacity.length > 0 ? withCapacity : candidates;
  if (pool.length === 0) return undefined;

  // Prefer the smallest kit that meets the target, then the cheapest of that size.
  const smallest = Math.min(...pool.map((part) => part.capacityGb ?? Number.MAX_SAFE_INTEGER));
  const sameCapacity = pool.filter((part) => (part.capacityGb ?? Number.MAX_SAFE_INTEGER) === smallest);
  return [...sameCapacity].sort((a, b) => a.priceEgp - b.priceEgp)[0] ?? pool[0];
}

function pickCase(options: BuilderOptions, board: BuildPart | undefined, kind: PresetKind): BuildPart | undefined {
  const form = inferMotherboardFormFactor(board);
  let candidates = options.case;
  if (form) {
    const supported = candidates.filter((part) => inferCaseSupport(part).includes(form));
    if (supported.length > 0) candidates = supported;
  }
  return pickClosestPrice(candidates, PRESET_PERCENTILES[kind].case);
}

function pickPsu(options: BuilderOptions, selection: BuildSelection): BuildPart | undefined {
  const wattageNeeded = recommendedPsuFor(estimatePower(selection));
  const withWattage = options.psu
    .map((part) => ({ part, watts: inferPsuWattage(part) }))
    .filter((entry): entry is { part: BuildPart; watts: number } => Boolean(entry.watts));
  const adequate = withWattage.filter((entry) => entry.watts >= wattageNeeded);
  if (adequate.length > 0) {
    return adequate.sort((a, b) => a.part.priceEgp - b.part.priceEgp || a.watts - b.watts)[0].part;
  }
  if (withWattage.length > 0) {
    return withWattage.sort((a, b) => b.watts - a.watts || a.part.priceEgp - b.part.priceEgp)[0].part;
  }
  return options.psu[0];
}

function pickCooler(options: BuilderOptions, cpu: BuildPart | undefined, percentile: number): BuildPart | undefined {
  const socket = inferCpuSocket(cpu);
  if (!socket) return undefined;
  const compatible = options.cooling.filter((part) => inferCoolerSockets(part).includes(socket));
  return pickClosestPrice(compatible, percentile);
}

function pickStorage(options: BuilderOptions, kind: PresetKind): BuildPart | undefined {
  const target = SSD_TARGET_GB[kind];
  const adequate = options.ssd.filter((part) => (part.capacityGb ?? 0) >= target);
  return pickClosestPrice(adequate.length > 0 ? adequate : options.ssd, PRESET_PERCENTILES[kind].ssd);
}

/** Build a compatible starting point from the catalog. */
export function buildPreset(options: BuilderOptions, kind: PresetKind): BuildSelection {
  const selection: BuildSelection = {};
  const { cpu, board } = pickCpuAndBoard(options, kind);
  if (cpu) selection.cpu = cpu;
  if (board) selection.motherboard = board;

  const ram = pickRam(options, board, kind);
  if (ram) selection.ram = ram;

  const gpu = pickClosestPrice(options.gpu, PRESET_PERCENTILES[kind].gpu);
  if (gpu) selection.gpu = gpu;

  const pcCase = pickCase(options, board, kind);
  if (pcCase) selection.case = pcCase;

  const psu = pickPsu(options, selection);
  if (psu) selection.psu = psu;

  const cooler = cpuIncludesCooler(cpu) ? undefined : pickCooler(options, cpu, PRESET_PERCENTILES[kind].cpu);
  if (cooler) selection.cooling = cooler;

  const storage = pickStorage(options, kind);
  if (storage) selection.ssd = storage;

  return selection;
}
