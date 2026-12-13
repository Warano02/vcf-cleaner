export function splitVcf(text) {
  const normalized = text.replace(/^\uFEFF/, "").replace(/\r\n?/g, "\n");
  const lines = normalized.split("\n");
  const unfolded = [];
  for (const line of lines) {
    if (/^[ \t]/.test(line) && unfolded.length) unfolded[unfolded.length - 1] += line.slice(1);
    else unfolded.push(line);
  }
  const cards = [];
  let current = [];
  for (const line of unfolded) {
    if (/^BEGIN:VCARD\s*$/i.test(line.trim())) current = [line];
    else if (current.length) {
      current.push(line);
      if (/^END:VCARD\s*$/i.test(line.trim())) {
        cards.push(current.join("\r\n").trim() + "\r\n");
        current = [];
      }
    }
  }
  return cards;
}

function unescapeVcard(value) {
  return value.replace(/\\n/gi, " ").replace(/\\,/g, ",").replace(/\\;/g, ";").replace(/\\\\/g, "\\");
}

export function getContactName(card) {
  const lines = card.split(/\r?\n/);
  const fn = lines.find(line => /^FN(?:;[^:]*)?:/i.test(line));
  if (fn) return unescapeVcard(fn.slice(fn.indexOf(":") + 1)).trim() || "Sans nom";
  const n = lines.find(line => /^N(?:;[^:]*)?:/i.test(line));
  if (n) {
    const parts = unescapeVcard(n.slice(n.indexOf(":") + 1)).split(";");
    return [parts[1], parts[0], parts[2], parts[3]].filter(Boolean).join(" ").trim() || "Sans nom";
  }
  return "Sans nom";
}

export function getPhones(card) {
  return card.split(/\r?\n/)
    .filter(line => /^TEL(?:;[^:]*)?:/i.test(line))
    .map(line => line.slice(line.indexOf(":") + 1).trim())
    .filter(Boolean);
}

export function normalizePhone(phone) {
  let value = phone.trim().replace(/^tel:/i, "").replace(/(?:ext\.?|x|poste)\s*\d+$/i, "");
  value = value.replace(/[^\d+]/g, "");
  if (value.startsWith("00")) value = "+" + value.slice(2);
  if (value.startsWith("+")) return "+" + value.slice(1).replace(/\D/g, "");
  return value.replace(/\D/g, "");
}

export function contactKeys(card) {
  return [...new Set(getPhones(card).map(normalizePhone).filter(Boolean))];
}

export function processContacts(files, mode) {
  const parsed = files.map(file => ({ name: file.name, cards: splitVcf(file.content) }));
  const total = parsed.reduce((sum, file) => sum + file.cards.length, 0);
  let output = [];
  let removed = 0;
  let sourceCards = [];

  if (mode === "compare") {
    const baseCards = parsed[0]?.cards || [];
    const incoming = parsed[1]?.cards || [];
    const existing = new Set(baseCards.flatMap(contactKeys));
    output = incoming.filter(card => {
      const keys = contactKeys(card);
      if (!keys.length) return true;
      if (keys.some(key => existing.has(key))) { removed++; return false; }
      keys.forEach(key => existing.add(key));
      return true;
    });
    sourceCards = incoming;
  } else {
    sourceCards = parsed.flatMap(file => file.cards);
    const seen = new Set();
    output = sourceCards.filter(card => {
      const keys = contactKeys(card);
      if (!keys.length) return true;
      if (keys.some(key => seen.has(key))) { removed++; return false; }
      keys.forEach(key => seen.add(key));
      return true;
    });
  }

  return { contacts: output, total, kept: output.length, removed, files: parsed.map(f => ({name:f.name,count:f.cards.length})) };
}
