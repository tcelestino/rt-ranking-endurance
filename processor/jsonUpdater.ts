import * as fs from 'fs';
import * as path from 'path';
import { normalize } from './participantsParser';

export interface ParticipantRecord {
  name: string;
  km: number[];
  // pace (s/km) de cada atividade, alinhado por índice com km; ausente até o primeiro pace registrado
  pace?: (number | null)[];
}

const MONTH_NAMES: Record<number, string> = {
  1: 'janeiro',
  2: 'fevereiro',
  3: 'marco',
  4: 'abril',
  5: 'maio',
  6: 'junho',
  7: 'julho',
  8: 'agosto',
  9: 'setembro',
  10: 'outubro',
  11: 'novembro',
  12: 'dezembro',
};

export function getFullYear(): number {
  return new Date().getFullYear();
}

export function getMonthName(month: number): string {
  const name = MONTH_NAMES[month];
  if (!name) throw new Error(`Mês inválido: ${month}`);
  return name;
}

export function getDataFilePath(gender: 'female' | 'male', month: number, year = getFullYear()): string {
  const monthStr = getMonthName(month);

  return path.resolve(process.cwd(), 'data', year.toString(), `${gender}-${monthStr}.json`);
}

function parseMonthFile(raw: string, filePath: string): ParticipantRecord[] {
  if (raw.trim() === '') {
    throw new Error(`Arquivo de dados vazio: ${filePath}. Remova o arquivo ou preencha com [].`);
  }
  try {
    return JSON.parse(raw) as ParticipantRecord[];
  } catch (err: any) {
    throw new Error(`JSON inválido em ${filePath}: ${err.message}`, { cause: err });
  }
}

export async function loadMonthData(gender: 'female' | 'male', month: number): Promise<ParticipantRecord[]> {
  const filePath = getDataFilePath(gender, month);
  let raw: string;
  try {
    raw = await fs.promises.readFile(filePath, 'utf-8');
  } catch (err: any) {
    if (err.code === 'ENOENT') return [];
    throw err;
  }
  return parseMonthFile(raw, filePath);
}

export function loadMonthDataSync(
  gender: 'female' | 'male',
  month: number,
  year = getFullYear(),
): ParticipantRecord[] {
  const filePath = getDataFilePath(gender, month, year);
  if (!fs.existsSync(filePath)) return [];
  return parseMonthFile(fs.readFileSync(filePath, 'utf-8'), filePath);
}

export function appendKm(
  data: ParticipantRecord[],
  name: string,
  km: number,
  pace: number | null = null,
): ParticipantRecord[] {
  const normalizedName = normalize(name);
  const existing = data.find((p) => p.name === name || normalize(p.name) === normalizedName);
  if (!existing) {
    data.push(pace === null ? { name, km: [km] } : { name, km: [km], pace: [pace] });
    return data;
  }

  if (pace !== null || existing.pace) {
    const paces = existing.pace ?? [];
    existing.pace = existing.km.map((_, i) => paces[i] ?? null);
    existing.pace.push(pace);
  }
  existing.km.push(km);
  return data;
}

export async function saveMonthData(
  gender: 'female' | 'male',
  month: number,
  data: ParticipantRecord[],
): Promise<void> {
  const filePath = getDataFilePath(gender, month);
  const dir = path.dirname(filePath);

  try {
    await fs.promises.mkdir(dir, { recursive: true });
    await fs.promises.writeFile(filePath, JSON.stringify(data, null, 2) + '\n', 'utf-8');
  } catch (err) {
    console.error(`Erro ao salvar dados em ${filePath}:`, err);
    throw err;
  }
}
