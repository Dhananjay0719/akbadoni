import { lazy, Suspense, useEffect } from 'react';
import { Outlet, Route, Routes } from 'react-router-dom';
import CallDock from './components/CallDock';
import Emblem from './components/Emblem';
import Footer from './components/Footer';
import Header from './components/Header';
import ListenBar from './components/ListenBar';
import Opening from './components/Opening';
import { useLang } from './lib/i18n';
import { ScrollTrigger } from './lib/motion';
import { ScrollManager } from './lib/nav';
import { useSite } from './lib/site';
import { startSmooth, stopSmooth } from './lib/smooth';
import About from './pages/About';
import Contact from './pages/Contact';
import GalleryPage from './pages/Gallery';
import Home from './pages/Home';
import JudgementDetail from './pages/JudgementDetail';
import Judgements from './pages/Judgements';
import { Disclaimer, Privacy } from './pages/Legal';
import Media from './pages/Media';
import NotFound from './pages/NotFound';
import PracticeAreas from './pages/PracticeAreas';
import Testimonials from './pages/Testimonials';

// The admin portal and the case diary are separate downloads that public visitors never fetch.
const AdminApp = lazy(() => import('./admin/AdminApp'));
const DiaryApp = lazy(() => import('./diary/DiaryApp'));

function Loading() {
  const { c } = useLang();
  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950" role="status" aria-label={c.common.loading}>
      <Emblem className="h-14 w-14 animate-pulse text-gold-400" />
    </div>
  );
}

function PublicLayout() {
  const { data, error, refresh } = useSite();
  const { c, lang } = useLang();

  useEffect(() => {
    startSmooth();
    return stopSmooth;
  }, []);
  // Lettering that arrives late changes the height of the page.
  useEffect(() => {
    let alive = true;
    document.fonts?.ready.then(() => alive && ScrollTrigger.refresh());
    return () => {
      alive = false;
    };
  }, [lang, data]);

  if (!data) {
    if (!error) return <Loading />;
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-6 bg-ink-950 px-6 text-center text-ivory-50">
        <p className="font-display text-3xl">{c.common.siteError}</p>
        <button type="button" className="btn-gold" onClick={refresh}>{c.common.tryAgain}</button>
      </div>
    );
  }
  return (
    <>
      <Opening name={data.settings.name} />
      <a href="#main" className="sr-only z-[70] bg-gold-400 px-4 py-3 text-ink-950 focus:not-sr-only focus:fixed focus:left-4 focus:top-4">{c.common.skip}</a>
      <Header />
      {/* A new language starts the page afresh, so nothing is left half-translated. */}
      <main id="main" key={lang} tabIndex={-1} className="focus:outline-none">
        <Outlet />
      </main>
      <Footer />
      <CallDock />
      <ListenBar />
    </>
  );
}

export default function App() {
  return (
    <>
      <ScrollManager />
      <Routes>
        <Route path="/admin/*" element={<Suspense fallback={<Loading />}><AdminApp /></Suspense>} />
        <Route path="/diary/*" element={<Suspense fallback={<Loading />}><DiaryApp /></Suspense>} />
        <Route element={<PublicLayout />}>
          <Route index element={<Home />} />
          <Route path="about" element={<About />} />
          <Route path="practice-areas" element={<PracticeAreas />} />
          <Route path="judgements" element={<Judgements />} />
          <Route path="judgements/:slug" element={<JudgementDetail />} />
          <Route path="media" element={<Media />} />
          <Route path="gallery" element={<GalleryPage />} />
          <Route path="testimonials" element={<Testimonials />} />
          <Route path="contact" element={<Contact />} />
          <Route path="disclaimer" element={<Disclaimer />} />
          <Route path="privacy" element={<Privacy />} />
          <Route path="*" element={<NotFound />} />
        </Route>
      </Routes>
    </>
  );
}
