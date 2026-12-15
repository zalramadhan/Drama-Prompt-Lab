import express from 'express';
import type { Request, Response } from 'express';
import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';

function getGeminiClient(timeoutMs = 55000): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw Object.assign(
      new Error(
        'GEMINI_API_KEY belum tersedia. Tambahkan environment variable GEMINI_API_KEY di Vercel (Project Settings > Environment Variables) atau di AI Studio Secrets.'
      ),
      { statusCode: 500 }
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      timeout: timeoutMs,
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

function safeParseModelJson<T>(rawText: string): T {
  let cleaned = rawText.trim();
  const fenceMatch = cleaned.match(/```(?:json)?\s*([\s\S]*?)\s*```/i);
  if (fenceMatch) {
    cleaned = fenceMatch[1].trim();
  }
  const firstObj = cleaned.indexOf('{');
  const firstArr = cleaned.indexOf('[');
  const startIdx =
    firstObj === -1
      ? firstArr
      : firstArr === -1
      ? firstObj
      : Math.min(firstObj, firstArr);
  if (startIdx > 0) {
    cleaned = cleaned.slice(startIdx);
  }
  const lastObj = cleaned.lastIndexOf('}');
  const lastArr = cleaned.lastIndexOf(']');
  const endIdx = Math.max(lastObj, lastArr);
  if (endIdx !== -1 && endIdx < cleaned.length - 1) {
    cleaned = cleaned.slice(0, endIdx + 1);
  }

  try {
    return JSON.parse(cleaned) as T;
  } catch {
    const withoutTrailingCommas = cleaned.replace(/,\s*([}\]])/g, '$1');
    return JSON.parse(withoutTrailingCommas) as T;
  }
}

async function generateJsonWithFallback<T>(
  ai: GoogleGenAI,
  params: Omit<Parameters<GoogleGenAI['models']['generateContent']>[0], 'model'>
): Promise<T> {
  const modelsToTry = ['gemini-4-hydrogen', 'gemini-3.1-flash-lite'];
  const maxRounds = 3;
  let lastErr: unknown;

  for (let round = 1; round <= maxRounds; round++) {
    for (const model of modelsToTry) {
      const t0 = Date.now();
      try {
        const isGemini4 = model.startsWith('gemini-4');
        const result = await ai.models.generateContent({
          ...params,
          model,
          config: isGemini4
            ? {
                ...(params.config ?? {}),
                thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
              }
            : params.config,
        });
        const parsed = safeParseModelJson<T>(result.text ?? '');
        console.log(`[gemini] ${model} succeeded on round ${round} in ${Date.now() - t0}ms`);
        return parsed;
      } catch (err) {
        lastErr = err;
        const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
        console.warn(
          `[gemini] ${model} round ${round} failed in ${Date.now() - t0}ms: ${msg.slice(0, 160)}`
        );
        const isRetryable =
          err instanceof SyntaxError ||
          msg.includes('json') ||
          msg.includes('unexpected token') ||
          msg.includes('429') ||
          msg.includes('resource_exhausted') ||
          msg.includes('quota') ||
          msg.includes('503') ||
          msg.includes('unavailable') ||
          msg.includes('high demand') ||
          msg.includes('500') ||
          msg.includes('deadline') ||
          msg.includes('fetch failed') ||
          msg.includes('timeout') ||
          msg.includes('aborted') ||
          msg.includes('econnreset');
        if (!isRetryable) {
          throw err;
        }
      }
    }
    if (round < maxRounds) {
      const backoffMs = round * 1500 + Math.floor(Math.random() * 500);
      await new Promise((resolve) => setTimeout(resolve, backoffMs));
    }
  }
  throw lastErr;
}

async function withRetry<T>(fn: () => Promise<T>, maxAttempts = 2): Promise<T> {
  let lastErr: unknown;
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      lastErr = err;
      const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
      const isTransient =
        msg.includes('503') ||
        msg.includes('unavailable') ||
        msg.includes('high demand') ||
        msg.includes('500') ||
        msg.includes('fetch failed') ||
        msg.includes('econnreset');
      if (!isTransient || attempt === maxAttempts) {
        throw err;
      }
      await new Promise((resolve) => setTimeout(resolve, 800 * attempt));
    }
  }
  throw lastErr;
}

function extractReadableError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err);
  try {
    const parsed = JSON.parse(raw);
    if (parsed?.error?.message) return String(parsed.error.message);
    if (parsed?.message) return String(parsed.message);
  } catch {
    // not JSON
  }
  return raw;
}

// Note: Never return HTTP 403, 502, 503, or 504 from Express API routes because
// reverse proxies can intercept those status codes and replace the JSON body with HTML.
function safeApiStatus(status: number): number {
  if (status === 403) return 401;
  if (status === 502 || status === 503 || status === 504) return 500;
  return status >= 400 && status < 600 ? status : 500;
}

function formatGeminiError(
  err: unknown,
  mode: 'text' | 'media' = 'text'
): { status: number; message: string; isPaidModelError: boolean } {
  const rawMessage = extractReadableError(err);
  const statusMatch = rawMessage.match(/\b(400|403|404|429|500|503)\b/);
  const rawStatus =
    (err as { statusCode?: number; status?: number })?.statusCode ??
    (err as { status?: number })?.status ??
    (statusMatch ? Number(statusMatch[1]) : 500);

  const lower = rawMessage.toLowerCase();
  const isQuotaOrPaid =
    rawStatus === 429 ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('billing') ||
    lower.includes('paid');

  if (rawStatus === 403 || lower.includes('permission_denied') || lower.includes('api_key_invalid')) {
    return {
      status: 401,
      message:
        'API key Gemini tidak valid atau belum memiliki izin. Periksa GEMINI_API_KEY di Environment Variables Vercel atau Secrets AI Studio.',
      isPaidModelError: false,
    };
  }

  if (isQuotaOrPaid) {
    if (mode === 'media') {
      return {
        status: 429,
        message:
          'Fitur generate gambar/video langsung memerlukan Gemini API key berbayar (Paid Tier) atau kuota sedang penuh. Kamu tetap bisa menyalin prompt di kartu ini untuk dipakai gratis di Google Flow.',
        isPaidModelError: true,
      };
    }
    return {
      status: 429,
      message:
        'Batas permintaan sementara (rate limit) tercapai. Tunggu beberapa detik lalu klik ulang tombol generate.',
      isPaidModelError: false,
    };
  }

  if (rawStatus === 503 || lower.includes('unavailable') || lower.includes('high demand')) {
    return {
      status: 500,
      message: 'Server AI sedang mengalami lonjakan trafik sementara. Silakan klik ulang tombol dalam beberapa detik.',
      isPaidModelError: false,
    };
  }

  return {
    status: safeApiStatus(rawStatus),
    message: rawMessage || 'Terjadi kesalahan saat menghubungi layanan Gemini.',
    isPaidModelError: false,
  };
}

function culturalDirective(style: string): string {
  if (style === 'indonesia') {
    return 'Gaya Drama Indonesia (sinetron modern / drama sosial & keluarga Indonesia, nama karakter lokal Indonesia, konflik emosional realistis, latar rumah tangga, kantor, atau jalanan urban Indonesia).';
  }
  if (style === 'china') {
    return 'Gaya Drama Pendek China (C-Drama vertikal modern / CEO rahasia / balas dendam keluarga / pernikahan kontrak / warisan mewah atau latar klasik modern Asia Timur, pacing cepat penuh ketegangan dan plot twist tajam).';
  }
  return 'Gaya Campuran Drama Indonesia & China (perpaduan ketegangan cepat, CEO/keluarga konglomerat ala C-Drama dengan kehangatan emosi, kultur, dan dialog khas Indonesia).';
}

function povCategoryDirective(category: string): string {
  if (category === 'daily-aesthetic') {
    return 'Kategori POV Keseharian & Estetika Sinematik (rutinitas pagi/malam yang tenang, menyeduh kopi, memasak ASMR visual, perjalanan kereta atau hujan, sudut kafe hangat, aktivitas hobi/seni, momen refleksi intim dari sudut pandang mata pertama).';
  }
  if (category === 'history-fantasy-profession') {
    return 'Kategori POV Sejarah, Fantasi & Sudut Pandang Profesi (menjadi prajurit atau pengrajin era kerajaan Nusantara/klasik, penyihir/petualang dunia fantasi, koki dapur sibuk, pilot kokpit, dokter bedah, penyelam laut dalam, atau profesi unik yang imersif).';
  }
  return 'Kategori Campuran POV Kreatif (perpaduan momen keseharian sinematik yang memikat dengan latar profesi unik, nuansa sejarah, atau sentuhan fantasi imersif).';
}

function povAudioDirective(audioMode: string): string {
  if (audioMode === 'inner-monologue') {
    return 'Mode Suara: Monolog Batin (suara hati / voiceover orang pertama "aku" dalam Bahasa Indonesia yang intim dan puitis, tanpa dialog langsung dengan orang lain atau minim interaksi vokal eksternal).';
  }
  if (audioMode === 'silent-sfx') {
    return 'Mode Suara: Tanpa Dialog (murni visual sudut pandang mata pertama, gerakan tangan, suara foley/ASMR tajam, napas atau langkah kaki, serta musik atmosferik tanpa ada ucapan/dialog).';
  }
  return 'Mode Suara: Dialog Lawan Bicara (tokoh lain menatap langsung ke lensa kamera dan berbicara kepada "kamu" dalam Bahasa Indonesia yang natural dan emosional).';
}

function enforceMaxChars(text: string, maxLen = 850): string {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (cleaned.length <= maxLen) return cleaned;
  const sliced = cleaned.slice(0, maxLen - 1);
  const lastSpace = sliced.lastIndexOf(' ');
  return (lastSpace > maxLen - 120 ? sliced.slice(0, lastSpace) : sliced).trim();
}

const app = express();
app.use(express.json({ limit: '50mb' }));

// Health endpoint
app.get('/api/health', (_req: Request, res: Response) => {
  res.json({ ok: true });
});

// Stage 1: Generate 10 AI Drama or POV Story Ideas
app.post('/api/drama/ideas', async (req: Request, res: Response) => {
  try {
    const {
      projectMode = 'drama',
      culturalStyle = 'campuran',
      povCategory = 'daily-aesthetic',
      povAudioMode = 'dialogue',
      customPremise = '',
    } = req.body ?? {};
    const ai = getGeminiClient();
    const isPov = projectMode === 'pov';

    const prompt = isPov
      ? `Kamu adalah sutradara kreatif video POV (Point-of-View orang pertama) paling imersif.
Buatkan tepat 10 ide konsep video POV sudut pandang mata pertama ("Kamu adalah...") yang sangat memikat, terasa nyata seolah penonton sendiri yang mengalaminya, memiliki detail sensori visual kuat, dan penutup yang berkesan.
${povCategoryDirective(povCategory)}
${povAudioDirective(povAudioMode)}
${customPremise ? `Tema atau kata kunci khusus kreator: "${customPremise}".` : ''}

Aturan untuk setiap ide:
- 'title': Judul POV yang langsung memancing rasa penasaran (contoh mulai dengan "POV: Kamu...").
- 'subgenre': Kategori atau suasana POV (misal: "POV Profesi · Dapur Fine Dining" atau "POV Estetik · Hujan Sore").
- 'culturalTag': Penanda latar era/setting (misal: "Keseharian Modern", "Era Kerajaan", "Dunia Fantasi", "Kokpit Malam").
- 'hook': Momen visual/sensori pertama saat kamera terbuka.
- 'summary': Alur pengalaman orang pertama yang padat.
- 'plotTwist': Momen klimaks, kejutan visual, atau titik balik pengalaman.
- 'endingMood': Kesan akhir yang tertinggal pada penonton.
Semua teks wajib dalam Bahasa Indonesia yang natural dan sinematik.`
      : `Kamu adalah showrunner dan penulis naskah drama pendek viral terbaik.
Buatkan tepat 10 ide judul drama AI yang sangat menarik, penuh emosi, memiliki konflik kuat, dan plot twist mengejutkan. Ending setiap cerita harus mengharukan atau membuat penonton merasa puas (satisfying karma/resolution).
${culturalDirective(culturalStyle)}
${customPremise ? `Tema atau permintaan khusus kreator: "${customPremise}".` : ''}

Sertakan ringkasan singkat yang padat namun menggigit untuk setiap cerita, hook pembuka, bocoran plot twist, dan nuansa ending. Semua teks wajib dalam Bahasa Indonesia yang natural dan sinematik.`;

    const ideas = await generateJsonWithFallback<Array<Record<string, unknown>>>(ai, {
      contents: prompt,
      config: {
        systemInstruction: isPov
          ? 'Output JSON array berisi tepat 10 objek ide video POV orang pertama dengan nomor urut 1 sampai 10. Tulis padat dan menggigit: maksimal 1-2 kalimat per field. Jangan gunakan tanda kutip ganda mentah di dalam string. Bahasa Indonesia natural.'
          : 'Output JSON array berisi tepat 10 objek ide cerita drama dengan nomor urut 1 sampai 10. Tulis padat dan menggigit: maksimal 1-2 kalimat per field. Jangan gunakan tanda kutip ganda mentah di dalam string. Bahasa Indonesia natural.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.ARRAY,
          items: {
            type: Type.OBJECT,
            properties: {
              index: { type: Type.INTEGER },
              title: { type: Type.STRING },
              subgenre: { type: Type.STRING },
              culturalTag: { type: Type.STRING },
              hook: { type: Type.STRING },
              summary: { type: Type.STRING },
              plotTwist: { type: Type.STRING },
              endingMood: { type: Type.STRING },
            },
            required: [
              'index',
              'title',
              'subgenre',
              'culturalTag',
              'hook',
              'summary',
              'plotTwist',
              'endingMood',
            ],
          },
        },
      },
    });

    res.json({ ideas });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res
      .status(formatted.status)
      .json({ error: formatted.message, isPaidModelError: formatted.isPaidModelError });
  }
});

// Stage 2: Generate Timed Script, Characters & Locations (All Dialogue Bahasa Indonesia)
app.post('/api/drama/script', async (req: Request, res: Response) => {
  try {
    const {
      projectMode = 'drama',
      idea,
      culturalStyle = 'campuran',
      povCategory = 'daily-aesthetic',
      povAudioMode = 'dialogue',
      totalDurationSec = 90,
      sceneDurationSec = 10,
      aspectRatio = '9:16',
    } = req.body ?? {};

    if (!idea?.title) {
      res.status(400).json({ error: 'Ide cerita wajib dipilih terlebih dahulu.' });
      return;
    }

    const sceneCount = Math.max(4, Math.round(Number(totalDurationSec) / Number(sceneDurationSec)));
    const ai = getGeminiClient();
    const isPov = projectMode === 'pov';

    const povAudioRule =
      povAudioMode === 'silent-sfx'
        ? `3. ATURAN SUARA (TANPA DIALOG): Untuk field 'dialogueIndo' di setiap scene, isi tepat dengan "(Tanpa dialog — fokus aksi visual, ASMR & SFX)". Fokuskan deskripsi suara pada 'sfxAndMusic' secara sangat detail.`
        : povAudioMode === 'inner-monologue'
        ? `3. ATURAN SUARA (MONOLOG BATIN): Semua 'dialogueIndo' WAJIB berupa monolog batin / suara hati orang pertama ("Aku...") dalam Bahasa Indonesia yang intim, reflektif, dan pas diucapkan dalam ${sceneDurationSec} detik.`
        : `3. ATURAN SUARA (DIALOG LAWAN BICARA): Semua 'dialogueIndo' WAJIB berupa ucapan Bahasa Indonesia dari lawan main yang menatap langsung ke lensa kamera (atau suara di sekitar tokoh utama) yang natural dan pas dalam ${sceneDurationSec} detik.`;

    const prompt = isPov
      ? `Berdasarkan konsep video POV berikut:
Judul: ${idea.title}
Subgenre: ${idea.subgenre}
Hook: ${idea.hook}
Ringkasan: ${idea.summary}
Klimaks/Twist: ${idea.plotTwist}
Akhir: ${idea.endingMood}
${povCategoryDirective(povCategory)}
${povAudioDirective(povAudioMode)}

Buatkan naskah video POV SUDUT PANDANG ORANG PERTAMA (First-Person POV) berdurasi ${totalDurationSec} detik yang dibagi TEPAT menjadi ${sceneCount} scene berdurasi masing-masing ${sceneDurationSec} detik (rasio ${aspectRatio}).
Aturan wajib:
1. Perspektif WAJIB 100% First-Person Camera: kamera adalah MATA tokoh utama ("kamu"). Tampilkan aksi tangan/lengan tokoh utama masuk ke frame, menoleh, melangkah, memegang benda, atau melihat lawan main menatap langsung ke lensa kamera. DILARANG menampilkan wajah tokoh utama dari luar!
2. Scene 1 wajib memiliki hook sensori & visual orang pertama yang langsung menghentikan scroll. Klimaks memuncak dan berakhir berkesan.
${povAudioRule}
4. Ekstrak daftar 'characters' HANYA untuk lawan main / tokoh yang terlihat di depan kamera (maksimal 4 tokoh). Jika konsep POV bersifat solo (misal rutinitas estetik sendirian, memasak, atau penjelajahan ruang tanpa orang lain), kembalikan 'characters' sebagai array kosong [].
5. Ekstrak semua lokasi unik (1 sampai 5 lokasi).
6. Untuk setiap lawan main (jika ada): tulis 'visualPrompt' dalam Bahasa Inggris bergaya ultra-realistic cinematic photography: sebutkan usia, fitur wajah realistis spesifik, gaya rambut, pakaian lengkap konsisten, tampak seluruh badan (full-body shot from head to toe), berdiri sendiri di latar studio polos netral tanpa orang lain.
7. Untuk setiap lokasi: tulis 'visualPrompt' dalam Bahasa Inggris bergaya ultra-realistic cinematic wide-angle photography: tampilkan lingkungan secara luas, pencahayaan dramatis, tanpa ada satu pun manusia di dalam frame (completely empty, zero people, no humans).`
      : `Berdasarkan ide cerita berikut:
Judul: ${idea.title}
Subgenre: ${idea.subgenre}
Hook: ${idea.hook}
Ringkasan: ${idea.summary}
Plot Twist: ${idea.plotTwist}
Ending: ${idea.endingMood}
${culturalDirective(culturalStyle)}

Buatkan alur drama lengkap berdurasi ${totalDurationSec} detik yang dibagi TEPAT menjadi ${sceneCount} scene berdurasi masing-masing ${sceneDurationSec} detik (rasio ${aspectRatio}).
Aturan wajib:
1. Scene 1 wajib memiliki hook visual & emosional yang sangat kuat untuk menghentikan scroll penonton.
2. Konflik emosional meningkat tajam di pertengahan, memuncak pada plot twist mengejutkan, dan ditutup ending yang mengharukan atau memuaskan.
3. SEMUA dialog karakter WAJIB berbahasa Indonesia yang padat, emosional, realistis, dan pas diucapkan dalam ${sceneDurationSec} detik.
4. Ekstrak daftar semua karakter (maksimal 5 karakter inti agar konsisten) dan semua lokasi (maksimal 5 lokasi unik).
5. Untuk setiap karakter: tulis 'visualPrompt' dalam Bahasa Inggris bergaya ultra-realistic cinematic photography: sebutkan usia, fitur wajah realistis spesifik, gaya rambut, ekspresi netral, pakaian lengkap spesifik yang konsisten di seluruh scene, tampak seluruh badan (full-body shot from head to toe), berdiri sendiri di latar studio polos netral tanpa orang lain.
6. Untuk setiap lokasi: tulis 'visualPrompt' dalam Bahasa Inggris bergaya ultra-realistic cinematic wide-angle photography: tampilkan lingkungan secara luas, pencahayaan dramatis, tanpa ada satu pun manusia di dalam frame (completely empty, zero people, no humans).`;

    const parsed = await generateJsonWithFallback<Record<string, unknown>>(ai, {
      contents: prompt,
      config: {
        systemInstruction: isPov
          ? 'Keluarkan JSON valid berisi characters (lawan main di depan kamera, boleh [] jika solo), locations, dan scenes bersudut pandang orang pertama (first-person POV) dengan jumlah scene tepat sesuai durasi. Tulis padat (1-2 kalimat per field). Bahasa Indonesia untuk naskah/dialog/monolog, Bahasa Inggris ultra-realistic cinematic untuk visualPrompt.'
          : 'Keluarkan JSON valid berisi characters, locations, dan scenes dengan jumlah scene tepat sesuai durasi. Tulis padat (1-2 kalimat per field) agar JSON lengkap tidak terpotong. Semua dialog scene wajib Bahasa Indonesia, sedangkan visualPrompt karakter dan lokasi dalam Bahasa Inggris ultra-realistic cinematic.',
        responseMimeType: 'application/json',
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            characters: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  role: { type: Type.STRING },
                  ageAndAppearance: { type: Type.STRING },
                  outfitConsistency: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                },
                required: [
                  'id',
                  'name',
                  'role',
                  'ageAndAppearance',
                  'outfitConsistency',
                  'visualPrompt',
                ],
              },
            },
            locations: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  name: { type: Type.STRING },
                  atmosphere: { type: Type.STRING },
                  environmentDetails: { type: Type.STRING },
                  visualPrompt: { type: Type.STRING },
                },
                required: [
                  'id',
                  'name',
                  'atmosphere',
                  'environmentDetails',
                  'visualPrompt',
                ],
              },
            },
            scenes: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  sceneNumber: { type: Type.INTEGER },
                  startSec: { type: Type.INTEGER },
                  endSec: { type: Type.INTEGER },
                  beatType: { type: Type.STRING },
                  characterIds: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING },
                  },
                  locationId: { type: Type.STRING },
                  actionSummary: { type: Type.STRING },
                  dialogueIndo: { type: Type.STRING },
                  cameraDirection: { type: Type.STRING },
                  sfxAndMusic: { type: Type.STRING },
                },
                required: [
                  'sceneNumber',
                  'startSec',
                  'endSec',
                  'beatType',
                  'characterIds',
                  'locationId',
                  'actionSummary',
                  'dialogueIndo',
                  'cameraDirection',
                  'sfxAndMusic',
                ],
              },
            },
          },
          required: ['characters', 'locations', 'scenes'],
        },
      },
    });

    res.json(parsed);
  } catch (err) {
    const formatted = formatGeminiError(err);
    res
      .status(formatted.status)
      .json({ error: formatted.message, isPaidModelError: formatted.isPaidModelError });
  }
});

// Stage 4: Generate <= 850 Character Copyable Scene Video Prompts
app.post('/api/drama/prompts', async (req: Request, res: Response) => {
  try {
    const {
      projectMode = 'drama',
      povAudioMode = 'dialogue',
      title = '',
      sceneDurationSec = 10,
      aspectRatio = '9:16',
      characters = [],
      locations = [],
      scenes = [],
    } = req.body ?? {};

    if (!Array.isArray(scenes) || scenes.length === 0) {
      res.status(400).json({ error: 'Naskah scene belum tersedia.' });
      return;
    }

    const ai = getGeminiClient();
    const isPov = projectMode === 'pov';

    const chunkSize = 6;
    const allPrompts: Array<{ sceneNumber: number; videoPrompt: string }> = [];

    for (let i = 0; i < scenes.length; i += chunkSize) {
      const sceneBatch = scenes.slice(i, i + chunkSize);
      const contextPayload = JSON.stringify({
        projectMode,
        povAudioMode: isPov ? povAudioMode : undefined,
        title,
        durationPerScene: `${sceneDurationSec} detik`,
        aspectRatio,
        characters: characters.map((c: Record<string, string>) => ({
          id: c.id,
          name: c.name,
          appearance: c.ageAndAppearance,
          outfit: c.outfitConsistency,
        })),
        locations: locations.map((l: Record<string, string>) => ({
          id: l.id,
          name: l.name,
          details: l.environmentDetails,
          atmosphere: l.atmosphere,
        })),
        scenes: sceneBatch,
      });

      const povAudioPromptRule =
        povAudioMode === 'silent-sfx'
          ? '3. ATURAN SUARA: Tanpa ucapan/dialog sama sekali (no spoken dialogue). Fokuskan pada suara foley/ASMR tajam, napas, langkah, atau lingkungan dan musik atmosferik.'
          : povAudioMode === 'inner-monologue'
          ? "3. ATURAN SUARA: Sertakan voiceover monolog batin Bahasa Indonesia (contoh: Voiceover batin: '...') + suara SFX detail + musik atmosferik."
          : "3. ATURAN SUARA: Sertakan dialog Bahasa Indonesia dari lawan main yang menatap langsung ke lensa kamera (gunakan tanda kutip tunggal '...') + SFX + musik.";

      const prompt = isPov
        ? `Buat prompt video FIRST-PERSON POV siap copy-paste untuk SETIAP scene di batch berikut.
Data naskah & referensi lawan main/lokasi:
${contextPayload}

Aturan KETAT untuk setiap 'videoPrompt':
1. Panjang karakter WAJIB MAKSIMAL 850 KARAKTER (target ideal 680–820 karakter). DILARANG keras melebihi 850 karakter!
2. WAJIB menjaga kamera sudut pandang orang pertama (First-person POV shot through protagonist's eyes, visible hands/arms/props entering foreground when acting, subtle natural handheld eye-level movement, NEVER showing the protagonist's own face).
${povAudioPromptRule}
4. Wajib mencantumkan referensi lokasi ([Ref Lokasi: Nama Tempat]) dan referensi lawan main ([Ref Lawan Main: Nama - pakaian konsisten]) HANYA jika ada lawan main di scene tersebut, beserta durasi (${sceneDurationSec}s) & rasio (${aspectRatio}).
5. Gunakan gaya ultra-realistic immersive cinematic POV.`
        : `Buat prompt video siap copy-paste untuk SETIAP scene di batch berikut.
Data naskah & referensi karakter/lokasi:
${contextPayload}

Aturan KETAT untuk setiap 'videoPrompt':
1. Panjang karakter WAJIB MAKSIMAL 850 KARAKTER (target ideal 680–820 karakter). DILARANG keras melebihi 850 karakter!
2. Wajib mencantumkan referensi karakter dan lokasi (contoh: [Ref Karakter: Nama - pakaian konsisten, Ref Lokasi: Nama Tempat]).
3. Wajib mencantumkan: durasi (${sceneDurationSec}s) & rasio (${aspectRatio}), gerakan tubuh karakter, ekspresi wajah detail, dialog Bahasa Indonesia (gunakan tanda kutip tunggal '...' di dalam dialog agar JSON aman), gerakan kamera sinematik, sound effect (SFX), dan musik dramatis.
4. Pastikan deskripsi wajah & pakaian tetap konsisten dengan data karakter di semua scene.
5. Gunakan gaya ultra-realistic cinematic drama.`;

      const batchResult = await generateJsonWithFallback<
        Array<{ sceneNumber: number; videoPrompt: string }>
      >(ai, {
        contents: prompt,
        config: {
          systemInstruction: isPov
            ? 'Output JSON array valid berisi sceneNumber dan videoPrompt. Pastikan setiap videoPrompt memiliki panjang <= 850 karakter, strictly first-person POV camera (eye-level, hands in foreground, never external shot of protagonist), mematuhi aturan suara POV, dan mencantumkan referensi lokasi/lawan main.'
            : 'Output JSON array valid berisi sceneNumber dan videoPrompt. Pastikan setiap videoPrompt memiliki panjang <= 850 karakter dan selalu menyertakan dialog Bahasa Indonesia, gerakan karakter, ekspresi, kamera, SFX, musik, serta konsistensi wajah/pakaian.',
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sceneNumber: { type: Type.INTEGER },
                videoPrompt: { type: Type.STRING },
              },
              required: ['sceneNumber', 'videoPrompt'],
            },
          },
        },
      });

      for (const item of batchResult) {
        allPrompts.push({
          sceneNumber: item.sceneNumber,
          videoPrompt: enforceMaxChars(item.videoPrompt ?? '', 850),
        });
      }
    }

    res.json({ prompts: allPrompts });
  } catch (err) {
    const formatted = formatGeminiError(err);
    res
      .status(formatted.status)
      .json({ error: formatted.message, isPaidModelError: formatted.isPaidModelError });
  }
});

// Stage 3 Optional In-App Image Generation
app.post('/api/drama/image', async (req: Request, res: Response) => {
  try {
    const { prompt, aspectRatio = '3:4' } = req.body ?? {};
    if (!prompt) {
      res.status(400).json({ error: 'Prompt gambar tidak boleh kosong.' });
      return;
    }

    const ai = getGeminiClient(55000);
    const response = await withRetry(() =>
      ai.models.generateContent({
        model: 'gemini-3.1-flash-lite-image',
        contents: {
          parts: [{ text: prompt }],
        },
        config: {
          imageConfig: {
            aspectRatio,
          },
        },
      })
    );

    let imageUrl = '';
    let mimeType = 'image/png';
    for (const part of response.candidates?.[0]?.content?.parts ?? []) {
      if (part.inlineData?.data) {
        mimeType = part.inlineData.mimeType ?? 'image/png';
        imageUrl = `data:${mimeType};base64,${part.inlineData.data}`;
        break;
      }
    }

    if (!imageUrl) {
      res.status(500).json({ error: 'Model tidak mengembalikan data gambar. Coba sesuaikan prompt.' });
      return;
    }

    res.json({ dataUrl: imageUrl, mimeType });
  } catch (err) {
    const formatted = formatGeminiError(err, 'media');
    res
      .status(formatted.status)
      .json({ error: formatted.message, isPaidModelError: formatted.isPaidModelError });
  }
});

// Stage 4 Optional In-App Video Generation (Omni Flash Interactions API + Storyboard Reference)
app.post('/api/drama/video', async (req: Request, res: Response) => {
  try {
    const {
      prompt,
      aspectRatio = '9:16',
      durationSec = 10,
      referenceImages = [],
    } = req.body ?? {};

    if (!prompt) {
      res.status(400).json({ error: 'Prompt video tidak boleh kosong.' });
      return;
    }

    const ai = getGeminiClient(240000);
    const modelDuration = durationSec >= 15 ? '15s' : '10s';

    const inputParts: Array<
      | { type: 'image'; mime_type: string; data: string }
      | { type: 'text'; text: string }
    > = [];

    const refs = Array.isArray(referenceImages) ? referenceImages.slice(0, 6) : [];
    const refNotes: string[] = [];

    refs.forEach((ref: { dataUrl?: string; mimeType?: string; label?: string }, idx: number) => {
      if (ref?.dataUrl && ref.dataUrl.includes(',')) {
        const base64 = ref.dataUrl.split(',')[1];
        const mime = ref.mimeType || 'image/png';
        if (base64) {
          inputParts.push({
            type: 'image',
            mime_type: mime,
            data: base64,
          });
          refNotes.push(`Reference Image ${idx + 1}: ${ref.label || 'Character/Location'}`);
        }
      }
    });

    const fullPrompt =
      refNotes.length > 0
        ? `Use the provided storyboard reference images for strict face, clothing, and environment consistency (${refNotes.join('; ')}).\n\n${prompt}`
        : prompt;

    inputParts.push({
      type: 'text',
      text: fullPrompt,
    });

    const interaction = await ai.interactions.create(
      {
        model: 'gemini-omni-1.2-flash',
        input: inputParts.length === 1 ? fullPrompt : inputParts,
        background: false,
        store: false,
        stream: false,
        response_format: {
          type: 'video',
          aspect_ratio: aspectRatio === '16:9' ? '16:9' : '9:16',
          duration: modelDuration,
          resolution: '720p',
        },
      },
      { timeout: 240000 }
    );

    const videoPart = interaction.output_video;
    if (videoPart?.data) {
      const mimeType = videoPart.mime_type || 'video/mp4';
      res.json({
        dataUrl: `data:${mimeType};base64,${videoPart.data}`,
        mimeType,
        modelDuration,
      });
      return;
    }

    if (videoPart?.uri) {
      res.json({
        videoUri: videoPart.uri,
        mimeType: videoPart.mime_type || 'video/mp4',
        modelDuration,
      });
      return;
    }

    res.status(500).json({ error: 'Video belum berhasil dihasilkan oleh model.' });
  } catch (err) {
    const formatted = formatGeminiError(err, 'media');
    res
      .status(formatted.status)
      .json({ error: formatted.message, isPaidModelError: formatted.isPaidModelError });
  }
});

// Never let unknown /api routes fall through to index.html
app.all('/api/*', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint API tidak ditemukan.' });
});

export default app;
