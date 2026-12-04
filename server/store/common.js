import crypto from 'node:crypto';

export const COLLECTIONS = ['judgements', 'media', 'testimonials', 'gallery', 'enquiries'];
export const newId = () => crypto.randomBytes(6).toString('hex');
