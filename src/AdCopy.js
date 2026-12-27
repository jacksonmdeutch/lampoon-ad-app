import React from 'react';
import { isLink } from './adHelpers';

function AdCopy({ value }) {
  if (!value) return <span className="no-copy">No copy</span>;
  if (!isLink(value)) return <span className="copy-file">{value}</span>;
  return <a className="link" href={value} target="_blank" rel="noreferrer">Copy</a>;
}

export default AdCopy;
