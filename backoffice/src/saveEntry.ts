import { isValidPace } from '../../processor/pace';
import { HttpError } from './errorHandler';

export interface SaveEntry {
  name: string;
  km: number;
  pace?: number | null;
  hash?: string;
  filename?: string;
  manual?: boolean;
}

// label: nome canônico do participante, usado nas mensagens de erro
export function validateSaveEntry(entry: SaveEntry, label: string): void {
  if (typeof entry.km !== 'number' || !Number.isFinite(entry.km) || entry.km <= 0) {
    throw new HttpError(400, `Km inválido para ${label}: ${entry.km}`);
  }
  if (entry.pace != null && !isValidPace(entry.pace)) {
    throw new HttpError(400, `Pace inválido para ${label}: ${entry.pace}`);
  }
  if (entry.manual !== true && (typeof entry.hash !== 'string' || !/^[a-f0-9]{64}$/.test(entry.hash))) {
    throw new HttpError(400, `Hash inválido para ${label}`);
  }
}
