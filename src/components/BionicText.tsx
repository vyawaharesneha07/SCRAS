import React from 'react';

interface BionicTextProps {
  text: string;
}

export const BionicText: React.FC<BionicTextProps> = ({ text }) => {
  // Split into segments of whitespace, punctuation, and words
  // This helps us target only the "word" part for bolding
  const segments = text.split(/([a-zA-Z0-9]+)/);

  return (
    <>
      {segments.map((segment, i) => {
        // If it's not a word (e.g. whitespace, punctuation), return as is
        if (!/[a-zA-Z0-9]+/.test(segment)) {
          return <span key={i} className="opacity-80">{segment}</span>;
        }

        // For actual words, find the midpoint and bold the first part
        const length = segment.length;
        const actualBoldLength = Math.ceil(length / 2);
        
        const boldPart = segment.slice(0, actualBoldLength);
        const restPart = segment.slice(actualBoldLength);

        return (
          <span key={i}>
            <span className="font-black opacity-100">{boldPart}</span>
            <span className="opacity-80 font-normal">{restPart}</span>
          </span>
        );
      })}
    </>
  );
};
