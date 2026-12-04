import { ImageUpload, PdfUpload, Select, TextArea, TextInput, Toggle, YouTubeInput } from './controls';
import { formatDate } from '../lib/format';

const LEGAL_AREAS = ['POCSO & Sexual Offences', 'Sexual Offences', 'Offences Against the Body', 'Offences Against Property', 'Criminal Appeal', 'Bail', 'Family', 'Land & Property', 'IT & Cyber', 'NDPS', 'Economic Offences', 'Civil'];
const grid = 'grid gap-5 md:grid-cols-2';
const byDate = (k) => (a, b) => String(b[k] || '').localeCompare(String(a[k] || ''));

export const judgementsConfig = {
  title: 'Judgements',
  singular: 'judgement',
  endpoint: '/judgements',
  intro: 'Each judgement appears in “Selected Judgements” and gets its own page. Featured judgements are shown on the homepage. Turn off “Document is public” to publish the case details without the PDF.',
  emptyHelp: 'Add a judgement with its case details and upload the PDF.',
  blank: () => ({ title: '', court: '', caseNumber: '', judgementDate: '', legalArea: '', outcome: 'Acquitted', summary: '', counsel: 'Shri Ajay Kumar Badoni', language: 'Hindi', document: '', documentPublic: true, published: true, featured: false, sortOrder: 0 }),
  sort: byDate('judgementDate'),
  search: (r) => [r.title, r.caseNumber, r.court, r.policeStation, r.legalArea].join(' '),
  viewUrl: (r) => `/judgements/${r.slug}`,
  hindi: [['title', 'Case title'], ['court', 'Court'], ['presidingOfficer', 'Presiding officer'], ['caseNumber', 'Case number'], ['firNumber', 'FIR / crime number'], ['policeStation', 'Police station'], ['sections', 'Sections / provisions'], ['outcome', 'Outcome'], ['counsel', 'Counsel'], ['language', 'Language of judgement'], ['summary', 'Summary', true]],
  columns: [
    { label: 'Case', render: (r) => <><p className="font-medium text-ink-900">{r.title}</p><p className="text-[0.88rem] text-stone-600">{r.caseNumber}</p></> },
    { label: 'Court', render: (r) => <span className="text-stone-600">{r.court}</span> },
    { label: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDate(r.judgementDate)}</span> },
    { label: 'Document', render: (r) => (r.document ? <a href={r.document} target="_blank" rel="noopener" className="text-gold-700 underline underline-offset-4">PDF</a> : <span className="text-wax-500">Missing</span>) },
  ],
  form: ({ value: v, set, errors: e }) => (
    <div className="space-y-6">
      <div className={grid}>
        <TextInput label="Case title" required value={v.title} onChange={(x) => set('title', x)} error={e.title} placeholder="State of Uttarakhand v. …" />
        <TextInput label="URL slug" value={v.slug} onChange={(x) => set('slug', x)} error={e.slug} help="Leave blank to generate from the title." />
        <TextInput label="Court" required value={v.court} onChange={(x) => set('court', x)} error={e.court} />
        <TextInput label="Presiding officer" value={v.presidingOfficer} onChange={(x) => set('presidingOfficer', x)} />
        <TextInput label="Case number" value={v.caseNumber} onChange={(x) => set('caseNumber', x)} error={e.caseNumber} placeholder="Sessions Trial No. …/…" />
        <TextInput label="FIR / crime number" value={v.firNumber} onChange={(x) => set('firNumber', x)} />
        <TextInput label="Police station" value={v.policeStation} onChange={(x) => set('policeStation', x)} />
        <TextInput label="Sections / provisions" value={v.sections} onChange={(x) => set('sections', x)} />
        <TextInput label="Date of judgement" type="date" value={v.judgementDate} onChange={(x) => set('judgementDate', x)} error={e.judgementDate} />
        <TextInput label="Legal area" value={v.legalArea} onChange={(x) => set('legalArea', x)} list="legal-areas" help="Pick a suggestion or type a new area." />
        <TextInput label="Outcome" value={v.outcome} onChange={(x) => set('outcome', x)} placeholder="Acquitted" />
        <TextInput label="Counsel" value={v.counsel} onChange={(x) => set('counsel', x)} />
        <TextInput label="Language of judgement" value={v.language} onChange={(x) => set('language', x)} />
        <TextInput label="Number of pages" type="number" min="0" value={v.pages} onChange={(x) => set('pages', x)} />
      </div>
      <datalist id="legal-areas">{LEGAL_AREAS.map((a) => <option key={a} value={a} />)}</datalist>
      <TextArea label="Summary" rows={5} value={v.summary} onChange={(x) => set('summary', x)} error={e.summary} help="A factual précis of the operative order. Do not state anything the judgement does not support." />
      <PdfUpload label="Judgement document (PDF)" value={v.document} error={e.document} name={v.slug || v.title} onUploaded={(r) => set({ document: r.path, pages: r.pages || v.pages })} />
      <div className="grid gap-4 md:grid-cols-3">
        <Toggle label="Published" help="Visible on the website" checked={v.published} onChange={(x) => set('published', x)} />
        <Toggle label="Featured" help="Shown on the homepage" checked={v.featured} onChange={(x) => set('featured', x)} />
        <Toggle label="Document is public" help="Allow viewing/downloading the PDF" checked={v.documentPublic} onChange={(x) => set('documentPublic', x)} />
      </div>
    </div>
  ),
};

export const mediaConfig = {
  title: 'Media',
  singular: 'video',
  endpoint: '/media',
  intro: 'Paste a YouTube link and it is embedded automatically. Videos load only when a visitor presses play, so the site stays fast. The Media page and homepage section appear once at least one video is published.',
  emptyHelp: 'Add a YouTube appearance, interview or news hearing by pasting its link.',
  blank: () => ({ url: '', title: '', description: '', date: '', category: '', thumbnail: '', featured: false, published: true, sortOrder: 0 }),
  sort: byDate('date'),
  search: (r) => [r.title, r.description, r.category].join(' '),
  viewUrl: () => '/media',
  hindi: [['title', 'Title'], ['description', 'Description', true]],
  columns: [
    { label: 'Video', render: (r) => <div className="flex items-center gap-3"><img src={r.thumbnail || `https://i.ytimg.com/vi/${r.videoId}/mqdefault.jpg`} alt="" className="h-12 w-20 object-cover" /><span className="font-medium text-ink-900">{r.title}</span></div> },
    { label: 'Category', render: (r) => r.category || '—' },
    { label: 'Date', render: (r) => <span className="whitespace-nowrap">{formatDate(r.date) || '—'}</span> },
  ],
  form: ({ value: v, set, errors: e }) => (
    <div className="space-y-6">
      <YouTubeInput value={v.url} onChange={(x) => set('url', x)} error={e.url} />
      <div className={grid}>
        <TextInput label="Title" required value={v.title} onChange={(x) => set('title', x)} error={e.title} />
        <TextInput label="Category" value={v.category} onChange={(x) => set('category', x)} placeholder="e.g. News hearing, Interview" />
        <TextInput label="Date" type="date" value={v.date} onChange={(x) => set('date', x)} error={e.date} />
      </div>
      <TextArea label="Description" value={v.description} onChange={(x) => set('description', x)} />
      <ImageUpload label="Custom thumbnail (optional)" kind="media" value={v.thumbnail} onUploaded={(r) => set('thumbnail', r.path)} onClear={() => set('thumbnail', '')} help="If empty, YouTube’s own thumbnail is used." />
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Published" checked={v.published} onChange={(x) => set('published', x)} />
        <Toggle label="Featured" help="Shown first and on the homepage" checked={v.featured} onChange={(x) => set('featured', x)} />
      </div>
    </div>
  ),
};

export const testimonialsConfig = {
  title: 'Testimonials',
  singular: 'testimonial',
  endpoint: '/testimonials',
  intro: 'Only publish genuine testimonials given with the author’s permission. The Testimonials section appears on the website once at least one testimonial is published. Note: the Bar Council of India restricts advertising by advocates — review testimonials with that in mind before publishing.',
  emptyHelp: 'When a client or colleague provides a testimonial, add it here.',
  blank: () => ({ name: '', designation: '', text: '', rating: 0, photo: '', date: '', featured: false, published: false, sortOrder: 0 }),
  search: (r) => [r.name, r.designation, r.text].join(' '),
  viewUrl: () => '/testimonials',
  hindi: [['designation', 'Designation / relationship'], ['text', 'Testimonial', true]],
  columns: [
    { label: 'Author', render: (r) => <><p className="font-medium text-ink-900">{r.name}</p><p className="text-[0.88rem] text-stone-600">{r.designation}</p></> },
    { label: 'Testimonial', render: (r) => <p className="line-clamp-2 max-w-md text-stone-600">{r.text}</p> },
    { label: 'Rating', render: (r) => (r.rating ? `${r.rating}/5` : '—') },
  ],
  form: ({ value: v, set, errors: e }) => (
    <div className="space-y-6">
      <div className={grid}>
        <TextInput label="Name" required value={v.name} onChange={(x) => set('name', x)} error={e.name} />
        <TextInput label="Designation / relationship" value={v.designation} onChange={(x) => set('designation', x)} placeholder="e.g. Advocate, Dehradun" />
        <Select label="Rating" value={String(v.rating || 0)} onChange={(x) => set('rating', Number(x))} options={[{ value: '0', label: 'No rating' }, ...[5, 4, 3, 2, 1].map((n) => ({ value: String(n), label: `${n} / 5` }))]} />
        <TextInput label="Date" type="date" value={v.date} onChange={(x) => set('date', x)} error={e.date} />
      </div>
      <TextArea label="Testimonial" required rows={6} value={v.text} onChange={(x) => set('text', x)} error={e.text} />
      <ImageUpload label="Photo (optional)" kind="testimonials" value={v.photo} onUploaded={(r) => set('photo', r.path)} onClear={() => set('photo', '')} />
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Published" checked={v.published} onChange={(x) => set('published', x)} />
        <Toggle label="Featured" help="Shown first" checked={v.featured} onChange={(x) => set('featured', x)} />
      </div>
    </div>
  ),
};

export const galleryConfig = {
  title: 'Gallery',
  singular: 'image',
  endpoint: '/gallery',
  intro: 'Featured images appear on the homepage and profile page. Lower “order” numbers appear first.',
  emptyHelp: 'Upload photographs from professional events and gatherings.',
  blank: () => ({ image: '', thumb: '', caption: '', alt: '', category: '', featured: false, published: true, sortOrder: 0 }),
  sort: (a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0),
  search: (r) => [r.caption, r.category, r.alt].join(' '),
  viewUrl: () => '/gallery',
  hindi: [['caption', 'Caption'], ['alt', 'Alt text']],
  columns: [
    { label: 'Image', render: (r) => <img src={r.thumb || r.image} alt="" className="h-14 w-20 object-cover" /> },
    { label: 'Caption', render: (r) => <p className="max-w-md text-stone-700">{r.caption || '—'}</p> },
    { label: 'Category', render: (r) => r.category || '—' },
    { label: 'Order', render: (r) => r.sortOrder ?? 0 },
  ],
  form: ({ value: v, set, errors: e }) => (
    <div className="space-y-6">
      <ImageUpload label="Photograph" kind="gallery" value={v.thumb || v.image} error={e.image} onUploaded={(r) => set({ image: r.path, thumb: r.thumb, width: r.width, height: r.height })} />
      <div className={grid}>
        <TextInput label="Caption" value={v.caption} onChange={(x) => set('caption', x)} help="Describe only what is known about the occasion." />
        <TextInput label="Alt text" value={v.alt} onChange={(x) => set('alt', x)} help="Describes the image for screen-reader users." />
        <TextInput label="Category" value={v.category} onChange={(x) => set('category', x)} placeholder="e.g. Conferences" />
        <TextInput label="Order" type="number" value={v.sortOrder} onChange={(x) => set('sortOrder', x)} />
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <Toggle label="Published" checked={v.published} onChange={(x) => set('published', x)} />
        <Toggle label="Featured" checked={v.featured} onChange={(x) => set('featured', x)} />
      </div>
    </div>
  ),
};
