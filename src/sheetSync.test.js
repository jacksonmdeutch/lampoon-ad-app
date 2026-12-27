import { readSheetRow, planSync, mergeIssues, isAdSheet } from './sheetSync';

const row = extra => ({ PERSON: 'Kit ', Company: 'Quill Co', 'Ad Size': '1/2 pg', ISSUE: 'Matt, Destination', ...extra });

test('recognizes the ad sheet', () => {
  expect(isAdSheet(['PERSON', 'Company', 'Ad Size', 'ISSUE'])).toBe(true);
  expect(isAdSheet(['Company Name'])).toBe(false);
});

test('reads issues and placed marks, using the sheet’s other issue names', () => {
  const ad = readSheetRow(row({ 'Avery: Placed?': 'yes ', 'MSS: Placed?': '' }));
  expect(ad).toMatchObject({ soldBy: 'Kit', issues: ['Matt', 'Destination'], placed: { Destination: true } });
});

test('keeps remarks as notes instead of losing them', () => {
  const ad = readSheetRow(row({ ISSUE: 'Matt, XX, May', 'MSS: Placed?': 'placed this, check copy', 'Sterling: Placed?': 'no, push' }));
  expect(ad.issues).toEqual(['Matt']);
  expect(ad.placed).toEqual({ Matt: true });
  expect(ad.notes).toBe('Issue in sheet: May. Matt: placed this, check copy. Sterling: no, push');
});

test('adds an issue the ad was placed in even if the list omits it', () => {
  expect(readSheetRow(row({ 'Hamza: Placed?': 'Yes' })).issues).toEqual(['Matt', 'Destination', 'Hamza']);
});

test('updates matches, adds new ads and leaves the rest alone', () => {
  const sheet = [readSheetRow(row()), readSheetRow(row({ Company: 'New Co' }))];
  const app = [
    { ...sheet[0], id: 'a', company: 'quill co', notes: 'mine', placed: { Matt: true } },
    { ...sheet[0], id: 'b', company: 'Other' },
  ];
  const plan = planSync(app, sheet);
  expect(plan.added.map(a => a.company)).toEqual(['New Co']);
  expect(plan.updated).toEqual([{ id: 'a', company: 'Quill Co', changes: { company: 'Quill Co' } }]);
  expect(plan.missing.map(a => a.id)).toEqual(['b']);
});

test('pairs several ads from one company by size', () => {
  const sheet = [readSheetRow(row({ 'Ad Size': 'Full' })), readSheetRow(row())];
  const app = [{ ...sheet[1], id: 'half' }, { ...sheet[0], id: 'full' }];
  expect(planSync(app, sheet)).toEqual({ added: [], updated: [], unchanged: 2, duplicates: [], missing: [] });
});

test('reports extra copies, keeping their placed marks and both sets of notes', () => {
  const sheet = [readSheetRow(row({ Details: 'from sheet' }))];
  const app = [
    { ...sheet[0], id: 'a', notes: 'from app' },
    { ...sheet[0], id: 'b', notes: 'from app', placed: { Matt: true } },
  ];
  const plan = planSync(app, sheet);
  expect(plan.updated).toEqual([{ id: 'b', company: 'Quill Co', changes: { notes: 'from app from sheet' } }]);
  expect(plan.duplicates.map(a => a.id)).toEqual(['a']);
  const after = [app[0], { ...app[1], notes: 'from app from sheet' }];
  expect(planSync(after, sheet)).toMatchObject({ updated: [], unchanged: 1 });
});

test('orders issues like the sheet and keeps extra ones', () => {
  expect(mergeIssues(['Larry', 'Hamza', 'Matt'], [{ issues: ['Lauren'] }])).toEqual(['Matt', 'Hamza', 'Lauren', 'Larry']);
});
