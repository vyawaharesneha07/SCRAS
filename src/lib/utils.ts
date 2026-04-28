import { type ClassValue, clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function sanitizeForSpeech(text: string): string {
  if (!text) return "";
  return text
    .replace(/[#*`_~|]/g, '') // Remove Markdown symbols and pipes
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1') // Keep link text, remove URL
    .replace(/!\[([^\]]*)\]\([^)]+\)/g, '') // Remove images
    .replace(/>/g, '') // Remove blockquote markers
    .replace(/- \[ [x ] \]/g, '') // Remove checklist markers
    .replace(/^[\s]*- /gm, '') // Remove bullet markers at start of lines
    .replace(/^[\s]*\+ /gm, '') // Remove plus markers at start of lines
    .replace(/^[\s]*\d+\. /gm, '') // Remove numbered list markers
    .replace(/[=]{3,}/g, '') // Remove horizontal rules (lines of ===)
    .replace(/[-]{3,}/g, '') // Remove horizontal rules (lines of ---)
    .replace(/[:]/g, ' ') // Replace colons with spaces to avoid reading them sometimes as "colon"
    .replace(/[^\w\s.,?!'"]/gi, ' ') // Remove almost all other special characters but keep some punctuation
    .replace(/\s+/g, ' ') // Normalize whitespace
    .trim();
}
