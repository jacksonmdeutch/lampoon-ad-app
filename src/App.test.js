import { adShape, isLink } from './adHelpers';

test.each([
  ['1x 1/2 pg color', 'half'],
  ['1/2 pg BW', 'half'],
  ['1/4 pg color', 'quarter'],
  ['1 full page', 'full'],
  ['Full pg spread', 'spread'],
  ['Inside Back Cover', 'full'],
  ['Centerfold Color', 'spread'],
  ['¼ page', 'quarter'],
  ['Unknown', 'unknown'],
  [undefined, 'unknown'],
])('reads the ad size %s', (size, shape) => {
  expect(adShape(size)).toBe(shape);
});

test('only web addresses count as links', () => {
  expect(isLink('https://drive.google.com/x')).toBe(true);
  expect(isLink('tracksmith.pdf')).toBe(false);
  // eslint-disable-next-line no-script-url
  expect(isLink('javascript:alert(1)')).toBe(false);
});
