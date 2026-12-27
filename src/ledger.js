import Papa from 'papaparse';

const legacySale = 'What did you sell? Ad? Banner? What type of ad? For when?';
function separate(value) {
  if (!value) return [];
  return Papa.parse(value, { delimiter: ';' }).data.flat().map(name => name.trim()).filter(Boolean);
}
function joinNames(names) {
  return Papa.unparse([names], { delimiter: ';' });
}

export function readRows(results, issues) {
  if (results.errors.length) throw new Error('The CSV has a malformed row. Check its quotes and columns, then try again.');
  const fields = results.meta.fields || [];
  const exported = fields.includes('Company') && fields.includes('Issues');
  if (!exported && !fields.includes('Company Name')) throw new Error('That file isn’t the Lampoon Ads sheet, an export from this app, or a sales sheet with a Company Name column.');
  const rows = [];
  for (const row of results.data) {
    const company = (row[exported ? 'Company' : 'Company Name'] || '').trim();
    if (!company || (!exported && company.includes('Paid?'))) continue;
    const sale = row[legacySale] || '';
    const names = exported ? separate(row.Issues) : issues.filter(i => sale.toLowerCase().includes(i.toLowerCase()));
    if (!exported && /graduation/i.test(sale)) names.push('Commencement');
    if (!exported && /back to school/i.test(sale)) names.push('Matt');
    if (!exported && sale && !names.length) names.push('Unknown');
    const list = [...new Set(names)];
    const placed = separate(row['Issues Placed']).filter(i => list.includes(i));
    rows.push({ company, issues: list, numIssues: list.length, placed: Object.fromEntries(placed.map(i => [i, true])),
      size: exported ? row.Size || '' : sale.split(/[-–]/)[0].trim(), soldBy: row['Sold By'] || '',
      adCopy: exported ? (row['Ad Copy'] === 'Not received' ? '' : row['Ad Copy'] || '') : (/^yes$/i.test(row['Ad Copy Received? (Yes/No)']?.trim()) ? row['Link to Ad Copy'] || '' : ''),
      notes: (exported ? row.Notes : row['Other notes']) || '' });
  }
  if (!rows.length) throw new Error('No ads found. Each row needs a company name.');
  return rows;
}

export function exportCSV(ads) {
  return Papa.unparse({ fields: ['Company', 'Sold By', 'Size', 'Issues', 'Num Issues', 'Issues Placed', 'Issues Remaining', 'Ad Copy', 'Notes'],
    data: ads.map(ad => {
      const placed = ad.issues.filter(i => (ad.placed || {})[i]);
      return [ad.company, ad.soldBy, ad.size, joinNames(ad.issues), ad.issues.length, joinNames(placed), ad.issues.length - placed.length, ad.adCopy, ad.notes];
    }) });
}

export const startingIssues = ['Matt', 'Sterling', 'Destination', '150th', 'Commencement', 'Hamza'];
