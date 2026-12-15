import React from 'react';
import { segmentUrduAndArabic } from '../utils/arabicTextFormatter';

interface FormattedIslamicTextProps {
  text: string;
  arabicClassName?: string;
}

export const FormattedIslamicText: React.FC<FormattedIslamicTextProps> = ({
  text,
  arabicClassName = 'font-arabic inline px-0.5',
}) => {
  const segments = React.useMemo(() => segmentUrduAndArabic(text), [text]);

  return (
    <>
      {segments.map((seg, idx) =>
        seg.isArabic ? (
          <span key={idx} className={arabicClassName} dir="rtl" lang="ar">
            {seg.text}
          </span>
        ) : (
          <React.Fragment key={idx}>{seg.text}</React.Fragment>
        )
      )}
    </>
  );
};
