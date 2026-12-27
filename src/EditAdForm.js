import React from 'react';
import AdForm from './AdForm';

function EditAdForm({ ad, issues, onSave, onClose }) {
  return (
    <AdForm
      title="Edit ad"
      submitLabel="Save changes"
      initial={{
        company: ad.company,
        soldBy: ad.soldBy || '',
        size: ad.size || '',
        issues: ad.issues,
        adCopy: ad.adCopy || '',
        notes: ad.notes || '',
      }}
      issues={issues}
      onSubmit={(form, localIssues) => onSave({ ...ad, ...form }, localIssues)}
      onClose={onClose}
    />
  );
}

export default EditAdForm;
