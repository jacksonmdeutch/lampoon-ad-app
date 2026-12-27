import React from 'react';
import { fireEvent, render, screen } from '@testing-library/react';
import Papa from 'papaparse';
import App from './App';
import { exportCSV, readRows } from './ledger';

jest.mock('./firebase', () => ({ auth: {}, db: {} }));
jest.mock('firebase/auth', () => ({
  onAuthStateChanged: (_, callback) => {
    callback(null);
    return () => {};
  },
}));
jest.mock('firebase/firestore', () => ({}));
jest.mock('firebase/storage', () => ({}));
beforeAll(() => {
  window.scrollTo = jest.fn();
  window.ResizeObserver = class {
    observe() {}
    disconnect() {}
  };
});

test('opens the sample issue without staff credentials and records a placement', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /sample issue/i }));
  const placement = screen.getByRole('button', { name: 'Placement for The Crooked Quill' });
  expect(placement).toHaveAttribute('aria-pressed', 'false');
  fireEvent.click(placement);
  expect(placement).toHaveAttribute('aria-pressed', 'true');
  return screen.findByText('Placement recorded', { exact: false });
});

test('exported copy, notes, issues and placements survive import', () => {
  const ad = {
    company: 'Ink, Inc.',
    size: 'Half',
    issues: ['Spring; Special', 'Fall'],
    numIssues: 2,
    placed: { Fall: true },
    adCopy: 'https://example.com/copy',
    notes: 'Proof "A"\nSigned',
    soldBy: 'Kit',
  };
  expect(readRows(Papa.parse(exportCSV([ad]), { header: true }), [])).toEqual([ad]);
});

test('reads the original sales sheet and recognizes graduation', () => {
  const csv =
    'Company Name,What did you sell? Ad? Banner? What type of ad? For when?,Other notes\nBow Press,Half page - Graduation,Proof needed';
  expect(readRows(Papa.parse(csv, { header: true }), [])).toEqual([
    expect.objectContaining({ company: 'Bow Press', issues: ['Commencement'], size: 'Half page' }),
  ]);
});

test('rejects a spreadsheet with unrelated headers', () => {
  expect(() => readRows(Papa.parse('Name,Count\nBow,1', { header: true }), [])).toThrow('Company Name');
});

test('the missing-copy filter follows the selected issue and resets when switching covers', () => {
  render(<App />);
  fireEvent.click(screen.getByRole('button', { name: /sample issue/i }));
  fireEvent.click(screen.getByRole('button', { name: 'Missing copy' }));
  expect(screen.getAllByRole('article')).toHaveLength(3);
  fireEvent.click(screen.getByRole('button', { name: /Choose issue/ }));
  fireEvent.click(screen.getByRole('button', { name: /Commencement/ }));
  expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getAllByRole('article')).toHaveLength(2);
});

test('staff entrance has no external links and desk tools close on Escape', () => {
  render(<App />);
  expect(screen.queryByRole('link')).not.toBeInTheDocument();
  const button = (name) => screen.getByRole('button', { name });
  fireEvent.click(button('Sample issue'));
  expect(screen.queryByText('Import CSV')).not.toBeInTheDocument();
  fireEvent.click(button('More actions'));
  fireEvent.keyDown(button('Import CSV'), { key: 'Escape' });
  expect(button('More actions')).toHaveFocus();
  expect(button('More actions')).toHaveAttribute('aria-expanded', 'false');
  fireEvent.click(button('More actions'));
  fireEvent.click(button('Advertisers'));
  expect(screen.getByRole('heading', { name: 'Advertisers' })).toBeInTheDocument();
  fireEvent.click(button('Back to ads'));
  expect(button(/Choose issue/)).toBeInTheDocument();
});
