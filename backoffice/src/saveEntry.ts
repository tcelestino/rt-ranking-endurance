import { isValidPace } from '../../processor/pace';
import { HttpError } from './errorHandler';

interface BaseEntry {
  name: string;
  km: number;
  pace?: number | null;
}

export interface ImageEntry extends BaseEntry {
  hash: string;
  filename: string;
  manual?: false;
}

export interface ManualEntry extends BaseEntry {
  manual: true;
}

export type SaveEntry = ImageEntry | ManualEntry;

// corpo recebido em /api/save, antes da validação
export interface RawSaveEntry extends BaseEntry {
  hash?: string;
  filename?: string;
  manual?: boolean;
}

export function isManualEntry(entry: SaveEntry): entry is ManualEntry {
  return entry.manual === true;
}

// label: nome canônico do participante, usado nas mensagens de erro
export function validateSaveEntry(entry: RawSaveEntry, label: string): asserts entry is SaveEntry {
  if (typeof entry.km !== 'number' || !Number.isFinite(entry.km) || entry.km <= 0) {
    throw new HttpError(400, `Km inválido para ${label}: ${entry.km}`);
  }
  if (entry.pace != null && !isValidPace(entry.pace)) {
    throw new HttpError(400, `Pace inválido para ${label}: ${entry.pace}`);
  }
  if (entry.manual === true) {
    if (entry.hash !== undefined || entry.filename !== undefined) {
      throw new HttpError(400, `Corrida manual de ${label} não aceita hash nem filename`);
    }
    return;
  }
  if (typeof entry.hash !== 'string' || !/^[a-f0-9]{64}$/.test(entry.hash)) {
    throw new HttpError(400, `Hash inválido para ${label}`);
  }
}

// Rejeita imagem repetida no lote ou já presente no cache. Corridas manuais não têm hash e são ignoradas.
export function assertNoDuplicateImages(
  items: { entry: SaveEntry; label: string }[],
  isCached: (hash: string) => boolean,
): void {
  const seen = new Set<string>();
  for (const { entry, label } of items) {
    if (isManualEntry(entry)) continue;
    if (seen.has(entry.hash) || isCached(entry.hash)) {
      throw new HttpError(409, `Imagem ${entry.filename} (${label}) já foi processada`);
    }
    seen.add(entry.hash);
  }
}

// Só imagens entram no cache de imagens
export function imageEntries(entries: SaveEntry[]): ImageEntry[] {
  return entries.filter((entry): entry is ImageEntry => !isManualEntry(entry));
}
