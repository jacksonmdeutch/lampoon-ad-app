import React from 'react';
import AdForm from './AdForm';

const BLANK = { company: '', soldBy: '', size: '', issues: [], adCopy: '', notes: '' };

function AddAdForm({ issues, onAddAd, onClose }) {
  return (
    <AdForm
      title="New ad"
      submitLabel="Add ad"
      initial={BLANK}
      issues={issues}
      onSubmit={(form, localIssues) => onAddAd({ ...form, placed: {}, id: Date.now() }, localIssues)}
      onClose={onClose}
    />
  );
}

export default AddAdForm;
