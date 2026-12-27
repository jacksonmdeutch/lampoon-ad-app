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
  fireEvent.click(screen.getByRole('button', { name: /Commencement/ }));
  expect(screen.getByRole('button', { name: 'All' })).toHaveAttribute('aria-pressed', 'true');
  expect(screen.getAllByRole('article')).toHaveLength(2);
});
