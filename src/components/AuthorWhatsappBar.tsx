import React from 'react';
import { BOOK_METADATA } from '../data/categories';

interface AuthorWhatsappBarProps {
  variant?: 'post' | 'footer';
  className?: string;
}

export const WhatsappIcon: React.FC<{ className?: string }> = ({ className = 'w-4 h-4' }) => (
  <svg
    viewBox="0 0 32 32"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    aria-hidden="true"
  >
    <circle cx="16" cy="16" r="15" fill="#16A34A" />
    <path
      d="M22.36 18.88c-.34-.17-2.02-1-2.34-1.11-.31-.12-.54-.17-.77.17-.23.34-.88 1.11-1.08 1.34-.2.23-.4.26-.74.09-.34-.17-1.45-.53-2.76-1.7-1.02-.91-1.71-2.04-1.91-2.38-.2-.34-.02-.52.15-.69.15-.15.34-.4.51-.6.17-.2.23-.34.34-.57.11-.23.06-.43-.03-.6-.09-.17-.77-1.85-1.05-2.54-.28-.67-.56-.58-.77-.59h-.66c-.23 0-.6.08-.91.43-.31.34-1.2 1.17-1.2 2.86 0 1.69 1.23 3.32 1.4 3.55.17.23 2.42 3.7 5.87 5.19.82.35 1.46.57 1.96.73.82.26 1.57.22 2.16.13.66-.1 2.02-.83 2.31-1.63.28-.8.28-1.48.2-1.63-.09-.15-.31-.23-.66-.4z"
      fill="#FFFFFF"
    />
  </svg>
);

export const AuthorWhatsappBar: React.FC<AuthorWhatsappBarProps> = ({
  variant = 'post',
  className = '',
}) => {
  const whatsappUrl = `https://wa.me/${BOOK_METADATA.whatsappIntl}`;

  if (variant === 'footer') {
    return (
      <div
        className={`flex flex-wrap items-center justify-center sm:justify-end gap-2.5 text-[#1C1917] ${className}`}
      >
        <span className="qa-footer-author-name font-bold font-urdu-tight">
          {BOOK_METADATA.author}
        </span>
        <span className="text-[#D6D0C4]" aria-hidden="true">
          |
        </span>
        <a
          href={whatsappUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="qa-footer-whatsapp-link inline-flex items-center gap-1.5 font-semibold hover:opacity-80 transition-opacity"
          title="واٹس ایپ رابطہ"
        >
          <WhatsappIcon className="qa-whatsapp-icon shrink-0" />
          <span dir="ltr" className="font-mono-tabular tracking-wide">
            {BOOK_METADATA.whatsapp}
          </span>
        </a>
      </div>
    );
  }

  return (
    <div
      className={`qa-post-author-bar mt-4 pt-3 border-t flex flex-wrap items-center justify-between gap-2 ${className}`}
    >
      <span className="qa-post-author-name font-urdu-tight font-bold">
        {BOOK_METADATA.author}
      </span>
      <a
        href={whatsappUrl}
        target="_blank"
        rel="noopener noreferrer"
        className="qa-post-whatsapp-link inline-flex items-center gap-1.5 font-semibold hover:opacity-80 transition-opacity"
        title="واٹس ایپ پر رابطہ کریں"
      >
        <WhatsappIcon className="qa-whatsapp-icon shrink-0" />
        <span dir="ltr" className="font-mono-tabular">
          {BOOK_METADATA.whatsapp}
        </span>
      </a>
    </div>
  );
};
