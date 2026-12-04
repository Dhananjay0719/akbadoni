import Colonnade from '../home/Colonnade';
import ContactBand from '../home/ContactBand';
import Credentials from '../home/Credentials';
import GalleryWall from '../home/GalleryWall';
import Hero from '../home/Hero';
import Introduction from '../home/Introduction';
import OnRecord from '../home/OnRecord';
import { MediaPreview, TestimonialsPreview } from '../home/Previews';
import Principle from '../home/Principle';
import Ticker from '../home/Ticker';
import { useLang } from '../lib/i18n';
import { usePageMeta } from '../lib/hooks';
import { useSite } from '../lib/site';

export default function Home() {
  const { data } = useSite();
  const { c } = useLang();
  const s = data.settings;
  usePageMeta(c.hero.meta(s.name));

  // § numbers follow the sections that are actually shown.
  let n = 0;
  const no = (shown) => (shown ? String((n += 1)) : '');
  const areas = s.practiceAreas || [];

  return (
    <>
      <Hero s={s} />
      <Ticker items={areas.map((a) => a.title)} />
      <Introduction s={s} no={no(true)} />
      {s.principle && <Principle text={s.principle} no={no(true)} />}
      <Credentials s={s} />
      <Colonnade areas={areas} judgements={data.judgements} no={no(areas.length)} />
      <OnRecord judgements={data.judgements} no={no(data.judgements.length)} />
      <GalleryWall gallery={data.gallery} no={no(data.gallery.length)} />
      <MediaPreview media={data.media} no={no(data.media.length)} />
      <TestimonialsPreview testimonials={data.testimonials} no={no(data.testimonials.length)} />
      <ContactBand s={s} />
    </>
  );
}
