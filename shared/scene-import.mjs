export const MAX_IMPORT_SCENES = 50;
export const MAX_IMPORT_TEXT = 12000;

export function validateImportedScenes(value) {
  if (!value || !Array.isArray(value.scenes) || !value.scenes.length || value.scenes.length > MAX_IMPORT_SCENES) {
    throw new Error('Use between 1 and 50 scenes per import.');
  }
  return value.scenes.map(scene => {
    if (!scene || typeof scene.number !== 'string' || scene.number.length > 30 ||
      typeof scene.description !== 'string' || !scene.description.trim() || scene.description.length > 300 ||
      typeof scene.time !== 'string' || (scene.time !== '' && !/^([01]\d|2[0-3]):[0-5]\d$/.test(scene.time))) {
      throw new Error('Some scenes could not be read. Try a clearer scene list.');
    }
    return { number: scene.number.trim(), description: scene.description.trim(), time: scene.time };
  });
}

function normalizeTime(text) {
  const match = text.trim().match(/^(\d{1,2}):(\d{2})\s*(am|pm)?$/i);
  if (!match) throw new Error('Use times such as 08:00 or 2:30 PM.');
  let hours = Number(match[1]);
  const minutes = Number(match[2]);
  if (minutes > 59 || hours > 23 || (match[3] && (hours < 1 || hours > 12))) throw new Error('One of the scene times is invalid.');
  if (match[3]) hours = hours % 12 + (match[3].toLowerCase() === 'pm' ? 12 : 0);
  return `${String(hours).padStart(2, '0')}:${match[2]}`;
}

export function parseSceneText(text) {
  if (typeof text !== 'string' || !text.trim() || text.length > MAX_IMPORT_TEXT) throw new Error('Paste a scene list of up to 12,000 characters.');
  const scenes = text.split(/\r?\n/).filter(line => line.trim()).map(line => {
    const parts = line.split('|').map(part => part.trim());
    if (parts.length > 1) {
      if (parts.length > 3) throw new Error('Use one scene per line: number | description | time.');
      return { number: parts[0], description: parts[1], time: parts[2] ? normalizeTime(parts[2]) : '' };
    }
    let description = line.trim().replace(/^[-*•]\s+/, '');
    const numberMatch = description.match(/^(?:scene\s+([\d]+[a-z]*)\s*[:.\-–—]?\s*|([\d]+[a-z]*)\s*[).:\-–—]\s*)/i);
    const number = numberMatch ? numberMatch[1] || numberMatch[2] : '';
    if (numberMatch) description = description.slice(numberMatch[0].length);
    const timeMatch = description.match(/\b\d{1,2}:\d{2}(?:\s*[ap]m\b)?/i);
    const time = timeMatch ? normalizeTime(timeMatch[0]) : '';
    if (timeMatch) description = description.replace(timeMatch[0], '').trim().replace(/\s+at$/i, '').trim();
    return { number, description, time };
  });
  return validateImportedScenes({ scenes });
}
