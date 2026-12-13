import {
  CulturalStyle,
  DramaProject,
  StoryIdea,
} from '../types/drama';

export function formatCulturalStyleLabel(style: CulturalStyle): string {
  switch (style) {
    case 'indonesia':
      return 'Drama Indonesia';
    case 'china':
      return 'Drama China';
    case 'campuran':
      return 'Campuran Indo-China';
    default:
      return style;
  }
}

export function formatTimecode(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function toSafeFilenameSlug(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/gi, '_')
    .replace(/^_+|_+$/g, '');
  return cleaned || 'naskah_drama';
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback to execCommand below
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    textarea.style.pointerEvents = 'none';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function buildFullScriptMarkdown(
  project: DramaProject,
  selectedIdea: StoryIdea | null
): string {
  const lines: string[] = [];
  const charMap = new Map(project.characters.map((c) => [c.id, c.name]));
  const locMap = new Map(project.locations.map((l) => [l.id, l.name]));

  lines.push(`# ${project.title || 'Naskah Drama Pendek'}`);
  lines.push('');
  lines.push(`- **Gaya Cerita:** ${formatCulturalStyleLabel(project.culturalStyle)}`);
  lines.push(`- **Total Durasi:** ${project.totalDurationSec} detik`);
  lines.push(`- **Durasi per Scene:** ${project.sceneDurationSec} detik`);
  lines.push(`- **Rasio Video:** ${project.aspectRatio}`);
  lines.push(`- **Jumlah Scene:** ${project.scenes.length} scene`);
  lines.push('');

  if (selectedIdea) {
    lines.push('## Ringkasan Cerita');
    lines.push('');
    lines.push(`- **Subgenre:** ${selectedIdea.subgenre} (${selectedIdea.culturalTag})`);
    lines.push(`- **Hook Pembuka:** ${selectedIdea.hook}`);
    lines.push(`- **Ringkasan:** ${selectedIdea.summary}`);
    lines.push(`- **Plot Twist:** ${selectedIdea.plotTwist}`);
    lines.push(`- **Nuansa Ending:** ${selectedIdea.endingMood}`);
    lines.push('');
  }

  if (project.characters.length > 0) {
    lines.push(`## Daftar Karakter (${project.characters.length})`);
    lines.push('');
    project.characters.forEach((char, idx) => {
      lines.push(`### ${idx + 1}. ${char.name} (${char.role})`);
      lines.push('');
      lines.push(`- **Wajah & Fisik:** ${char.ageAndAppearance}`);
      lines.push(`- **Pakaian Konsisten:** ${char.outfitConsistency}`);
      if (char.visualPrompt?.trim()) {
        lines.push(`- **Prompt Karakter:** ${char.visualPrompt.trim()}`);
      }
      lines.push('');
    });
  }

  if (project.locations.length > 0) {
    lines.push(`## Daftar Lokasi (${project.locations.length})`);
    lines.push('');
    project.locations.forEach((loc, idx) => {
      lines.push(`### ${idx + 1}. ${loc.name} (${loc.atmosphere})`);
      lines.push('');
      lines.push(`- **Detail Lingkungan:** ${loc.environmentDetails}`);
      if (loc.visualPrompt?.trim()) {
        lines.push(`- **Prompt Lokasi:** ${loc.visualPrompt.trim()}`);
      }
      lines.push('');
    });
  }

  lines.push(`## Alur & Naskah Lengkap per Scene (${project.scenes.length} Scene)`);
  lines.push('');

  project.scenes.forEach((scene) => {
    const sceneLabel = `Scene ${String(scene.sceneNumber).padStart(2, '0')}`;
    const timeRange = `${formatTimecode(scene.startSec)} – ${formatTimecode(scene.endSec)}`;
    const locName = locMap.get(scene.locationId) || scene.locationId;
    const charNames =
      scene.characterIds.length > 0
        ? scene.characterIds.map((id) => charMap.get(id) || id).join(', ')
        : '-';

    lines.push(`### ${sceneLabel} (${timeRange}) — ${scene.beatType}`);
    lines.push('');
    lines.push(`- **Lokasi:** ${locName}`);
    lines.push(`- **Karakter:** ${charNames}`);
    lines.push(`- **Aksi & Visual:** ${scene.actionSummary}`);
    lines.push(`- **Dialog (Bahasa Indonesia):** "${scene.dialogueIndo}"`);
    lines.push(`- **Kamera:** ${scene.cameraDirection}`);
    lines.push(`- **SFX & Musik:** ${scene.sfxAndMusic}`);
    if (scene.videoPrompt?.trim()) {
      lines.push(`- **Prompt Video (${scene.videoPrompt.trim().length}/850 kar.):** ${scene.videoPrompt.trim()}`);
    }
    lines.push('');
  });

  return lines.join('\n').trim() + '\n';
}

export function buildFullScriptTxt(
  project: DramaProject,
  selectedIdea: StoryIdea | null
): string {
  const lines: string[] = [];
  const charMap = new Map(project.characters.map((c) => [c.id, c.name]));
  const locMap = new Map(project.locations.map((l) => [l.id, l.name]));

  lines.push('DRAMATIK STUDIO — NASKAH DRAMA LENGKAP');
  lines.push('==================================================');
  lines.push(`Judul          : ${project.title || 'Naskah Drama Pendek'}`);
  lines.push(`Gaya Cerita    : ${formatCulturalStyleLabel(project.culturalStyle)}`);
  lines.push(`Total Durasi   : ${project.totalDurationSec} detik (${project.scenes.length} scene)`);
  lines.push(`Durasi/Scene   : ${project.sceneDurationSec} detik`);
  lines.push(`Rasio Video    : ${project.aspectRatio}`);
  lines.push('');

  if (selectedIdea) {
    lines.push('RINGKASAN CERITA');
    lines.push('--------------------------------------------------');
    lines.push(`Subgenre       : ${selectedIdea.subgenre} (${selectedIdea.culturalTag})`);
    lines.push(`Hook Pembuka   : ${selectedIdea.hook}`);
    lines.push(`Ringkasan      : ${selectedIdea.summary}`);
    lines.push(`Plot Twist     : ${selectedIdea.plotTwist}`);
    lines.push(`Nuansa Ending  : ${selectedIdea.endingMood}`);
    lines.push('');
  }

  if (project.characters.length > 0) {
    lines.push(`DAFTAR KARAKTER (${project.characters.length})`);
    lines.push('--------------------------------------------------');
    project.characters.forEach((char, idx) => {
      lines.push(`${idx + 1}. ${char.name} (${char.role})`);
      lines.push(`   Wajah & Fisik   : ${char.ageAndAppearance}`);
      lines.push(`   Pakaian         : ${char.outfitConsistency}`);
      if (char.visualPrompt?.trim()) {
        lines.push(`   Prompt Karakter : ${char.visualPrompt.trim()}`);
      }
      lines.push('');
    });
  }

  if (project.locations.length > 0) {
    lines.push(`DAFTAR LOKASI (${project.locations.length})`);
    lines.push('--------------------------------------------------');
    project.locations.forEach((loc, idx) => {
      lines.push(`${idx + 1}. ${loc.name} (${loc.atmosphere})`);
      lines.push(`   Detail          : ${loc.environmentDetails}`);
      if (loc.visualPrompt?.trim()) {
        lines.push(`   Prompt Lokasi   : ${loc.visualPrompt.trim()}`);
      }
      lines.push('');
    });
  }

  lines.push(`ALUR & NASKAH PER SCENE (${project.scenes.length} SCENE)`);
  lines.push('==================================================');
  lines.push('');

  project.scenes.forEach((scene) => {
    const sceneLabel = `SCENE ${String(scene.sceneNumber).padStart(2, '0')}`;
    const timeRange = `${formatTimecode(scene.startSec)} - ${formatTimecode(scene.endSec)}`;
    const locName = locMap.get(scene.locationId) || scene.locationId;
    const charNames =
      scene.characterIds.length > 0
        ? scene.characterIds.map((id) => charMap.get(id) || id).join(', ')
        : '-';

    lines.push(`[${sceneLabel} | ${timeRange} | ${scene.beatType}]`);
    lines.push(`Lokasi      : ${locName}`);
    lines.push(`Karakter    : ${charNames}`);
    lines.push(`Aksi/Visual : ${scene.actionSummary}`);
    lines.push(`Dialog      : "${scene.dialogueIndo}"`);
    lines.push(`Kamera      : ${scene.cameraDirection}`);
    lines.push(`SFX & Musik : ${scene.sfxAndMusic}`);
    if (scene.videoPrompt?.trim()) {
      lines.push(`Prompt Video: ${scene.videoPrompt.trim()}`);
    }
    lines.push('');
  });

  return lines.join('\n').trim() + '\n';
}
