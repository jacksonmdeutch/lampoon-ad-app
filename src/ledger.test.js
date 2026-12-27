import Papa from 'papaparse';
import { exportCSV, readRows } from './ledger';

const parse = csv => Papa.parse(csv, { header: true });

test('an exported file can be imported again without losing anything', () => {
  const ad = {
    company: 'Ink, Inc.', size: 'Half', issues: ['Spring; Special', 'Fall'], numIssues: 2, placed: { Fall: true },
    adCopy: 'https://example.com/copy', notes: 'Proof "A"\nSigned', soldBy: 'Kit',
  };
  expect(readRows(parse(exportCSV([ad])), [])).toEqual([ad]);
});

test('reads the original sales sheet and recognizes graduation', () => {
  const csv = 'Company Name,What did you sell? Ad? Banner? What type of ad? For when?,Other notes\nBow Press,Half page - Graduation,Proof needed';
  expect(readRows(parse(csv), [])).toEqual([
    expect.objectContaining({ company: 'Bow Press', issues: ['Commencement'], size: 'Half page' }),
  ]);
});

test('rejects a spreadsheet with unrelated headers', () => {
  expect(() => readRows(parse('Name,Count\nBow,1'), [])).toThrow('Company Name');
});
