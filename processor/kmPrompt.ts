import { parsePace } from './pace';

export interface ActivityResult {
  km: number;
  pace: number | null;
}

export const SYSTEM_PROMPT = 'You are a data extraction API. Reply with a single valid JSON object and nothing else.';

export const ACTIVITY_PROMPT = `Extract the total running distance and the average pace from this screenshot.
Rules:
1. Return ONLY a JSON object: {"km": <number>, "pace": "<m:ss>" | null}.
2. "km": total distance as a decimal number using '.' separator, or null if not found.
3. "pace": the AVERAGE pace per km (e.g. "5:45"). Ignore split/lap paces. Use null if no average pace is shown.
4. No units, markdown or explanation.
5. Always convert pace to "m:ss": never include quotes (' or "), "/km" or "min" in the value.
Examples: "10,5 km" and "Pace médio 5'45\\"/km" -> {"km": 10.5, "pace": "5:45"} | "5.25 km" only -> {"km": 5.25, "pace": null}`;

function parseKm(value: unknown, raw: string): number {
  const km = typeof value === 'number' ? value : parseFloat(String(value ?? '').replace(',', '.'));
  if (!Number.isFinite(km)) throw new Error(`Não foi possível extrair km: "${raw}"`);
  return km;
}

function toActivity(parsed: { km?: unknown; pace?: unknown }, raw: string): ActivityResult {
  const pace = typeof parsed.pace === 'string' ? parsePace(parsed.pace) : null;
  return { km: parseKm(parsed.km, raw), pace };
}

// o modelo às vezes copia o pace do print (6'12"/km) sem escapar as aspas,
// o que invalida o JSON; os dois campos ainda são legíveis
function extractFields(json: string): { km?: string; pace?: string } {
  return {
    km: json.match(/"km"\s*:\s*"?(\d+(?:[.,]\d+)?)/)?.[1],
    pace: json.match(/"pace"\s*:\s*"([^}]*)/)?.[1],
  };
}

// sem JSON, só aceita a resposta que é apenas a distância; em prosa, qualquer
// número (ex.: "1." de uma lista) seria gravado como km
function parseBareKm(raw: string): number {
  const km = raw.match(/^(\d+(?:[.,]\d+)?)\s*(?:km)?\.?$/i)?.[1];
  return parseKm(km, raw);
}

// O Workers AI devolve `response` já parseado (objeto) quando a saída é JSON válido
// e texto nos demais casos. Aceita os dois formatos.
export function parseActivityResponse(response: unknown): ActivityResult {
  if (typeof response === 'object' && response !== null) {
    return toActivity(response as { km?: unknown; pace?: unknown }, JSON.stringify(response));
  }

  const raw = String(response ?? '').trim();
  const json = raw.match(/\{[\s\S]*\}/);
  if (!json) return { km: parseBareKm(raw), pace: null };

  let parsed: { km?: unknown; pace?: unknown };
  try {
    parsed = JSON.parse(json[0]);
  } catch {
    parsed = extractFields(json[0]);
  }
  return toActivity(parsed, raw);
}
