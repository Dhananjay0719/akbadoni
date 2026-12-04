// Shapes stored content into what the public website may see.

import { collection, settings } from './store.js';
import { youTubeThumbnail } from '../shared/youtube.js';
import { judgementFilePath } from './filestore.js';
import { mailConfigured } from './mailer.js';

const byDateDesc = (key) => (a, b) => String(b[key] || '').localeCompare(String(a[key] || '')) || (a.sortOrder ?? 0) - (b.sortOrder ?? 0);
const bySort = (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0);

export function publicJudgement(j) {
  const { legacyFile, documentPublic, ...rest } = j;
  return { ...rest, document: documentPublic ? judgementFilePath(j.document) : '' };
}

export async function publicSite() {
  const [s, rawJudgements, rawMedia, rawTestimonials, rawGallery] = await Promise.all([
    settings.get(),
    collection('judgements').all(),
    collection('media').all(),
    collection('testimonials').all(),
    collection('gallery').all(),
  ]);
  const judgements = rawJudgements.filter((j) => j.published).sort(byDateDesc('judgementDate')).map(publicJudgement);
  const media = rawMedia.filter((m) => m.published).sort(byDateDesc('date')).map((m) => ({
    ...m,
    thumbnail: m.thumbnail || youTubeThumbnail(m.videoId),
  }));
  const testimonials = rawTestimonials.filter((t) => t.published).sort((a, b) => Number(b.featured) - Number(a.featured) || bySort(a, b));
  const gallery = rawGallery.filter((g) => g.published).sort(bySort);
  const { contentVersion, ...publicSettings } = s;
  return {
    settings: {
      ...publicSettings,
      practiceAreas: (s.practiceAreas || []).filter((p) => p.published).map(({ note, ...p }) => p),
    },
    judgements,
    media,
    testimonials,
    gallery,
    // whether a copy of each enquiry is e-mailed to the office (the privacy policy says so)
    enquiryMail: mailConfigured(),
  };
}
