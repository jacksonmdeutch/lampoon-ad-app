// Reads the "Outstanding ads" Google Sheet (downloaded as CSV) and works out
// what has to change in the app so the two agree.

// The order issues appear in, and the sheet's "Placed?" column for each.
// The sheet calls some issues by another name in those columns.
const COLUMNS = [
  ['Matt', 'MSS: Placed?'],
  ['Sterling', 'Sterling: Placed?'],
  ['150th', '150th: Placed?'],
  ['Destination', 'Avery: Placed?'],
  ['Commencement', 'Caden: Placed?'],
  ['Hamza', 'Hamza: Placed?'],
  ['Lauren', 'Lauren: Placed?'],
  ['Gunnar', 'Gunnar: Placed?'],
  ['Southern Living', 'Southern Living: Placed?'],
];

const clean = value => (value || '').replace(/\s+/g, ' ').trim();
const key = value => clean(value).toLowerCase();

export const isAdSheet = fields => ['Company', 'Ad Size', 'ISSUE'].every(f => fields.includes(f));

export function readSheetRow(row) {
  const issues = [];
  const notes = [];
  const add = issue => { if (!issues.includes(issue)) issues.push(issue); };

  if (clean(row.Details)) notes.push(clean(row.Details));

  clean(row.ISSUE).split(',').map(clean).filter(Boolean).forEach(name => {
    const known = COLUMNS.find(([issue]) => key(issue) === key(name));
    if (known) add(known[0]);
    else if (!/^x+$/i.test(name)) notes.push(`Issue in sheet: ${name}`);
  });

  const placed = {};
  COLUMNS.forEach(([issue, column]) => {
    const mark = clean(row[column]);
    if (!mark) return;
    if (/^(yes|placed)\b/i.test(mark)) {
      add(issue);
      placed[issue] = true;
    }
    if (!/^yes$/i.test(mark)) notes.push(`${issue}: ${mark}`);
  });

  return {
    company: clean(row.Company),
    soldBy: clean(row.PERSON),
    size: clean(row['Ad Size']),
    issues,
    numIssues: parseInt(row['HOW MANY ISSUES'], 10) || issues.length,
    adCopy: clean(row['AD COPY']),
    notes: notes.join('. '),
    placed,
  };
}

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const sorted = object => Object.keys(object).filter(k => object[k]).sort();

// Ads are matched by company, then by size when a company has several.
// The sheet wins, but a blank cell never erases what the app already has, notes
// are combined, and an ad marked placed in any of its copies stays placed.
// Copies beyond what the sheet lists come back as duplicates.
const marks = ad => Object.keys(ad.placed || {}).filter(i => ad.placed[i]);

function combineNotes(current, incoming) {
  if (!current || incoming.includes(current)) return incoming || current;
  return current.includes(incoming) ? current : `${current} ${incoming}`;
}

export function planSync(ads, sheetAds) {
  const unused = new Set([...ads].sort((a, b) => marks(b).length - marks(a).length));
  const matches = new Map();
  const match = test => sheetAds.forEach(row => {
    if (matches.has(row)) return;
    const found = [...unused].find(ad => key(ad.company) === key(row.company) && test(ad, row));
    if (found) {
      matches.set(row, found);
      unused.delete(found);
    }
  });
  match((ad, row) => key(ad.size) === key(row.size));
  match(() => true);

  const companies = new Set(sheetAds.map(row => key(row.company)));
  const duplicates = [...unused].filter(ad => companies.has(key(ad.company)));
  const missing = [...unused].filter(ad => !companies.has(key(ad.company)));

  const added = [];
  const updated = [];
  let unchanged = 0;
  sheetAds.forEach(row => {
    const ad = matches.get(row);
    if (!ad) {
      added.push(row);
      return;
    }
    const issues = row.issues.length ? row.issues : (ad.issues || []).filter(i => i !== 'Unknown');
    const copies = [ad, ...duplicates.filter(d => key(d.company) === key(row.company) && key(d.size) === key(ad.size))];
    const next = {
      company: row.company,
      soldBy: row.soldBy || ad.soldBy || '',
      size: row.size || ad.size || '',
      issues,
      numIssues: row.numIssues || ad.numIssues || issues.length,
      adCopy: row.adCopy || ad.adCopy || '',
      notes: combineNotes(ad.notes || '', row.notes),
      placed: Object.fromEntries(issues.filter(i => row.placed[i] || copies.some(copy => marks(copy).includes(i))).map(i => [i, true])),
    };
    const changes = Object.fromEntries(Object.entries(next).filter(([field, value]) => (
      field === 'placed' ? !same(sorted(value), sorted(ad.placed || {})) : !same(value, ad[field])
    )));
    if (Object.keys(changes).length) updated.push({ id: ad.id, company: row.company, changes });
    else unchanged += 1;
  });

  return { added, updated, unchanged, duplicates, missing };
}

export function mergeIssues(current, sheetAds) {
  const used = new Set([...current, ...sheetAds.flatMap(ad => ad.issues)]);
  const known = COLUMNS.map(([issue]) => issue);
  return [...known.filter(i => used.has(i)), ...current.filter(i => !known.includes(i))];
}
