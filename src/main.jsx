import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import './styles.css';
import { OfficeMaster } from './OfficeMaster';
import { ServicesMenu } from './ServicesMenu';

const asset = (name) => `${import.meta.env.BASE_URL}assets/${name}`;

function App() {
  const [selectedRoom, setSelectedRoom] = useState(null);
  const [scrollProgress, setScrollProgress] = useState(0);
  const [itProgress, setItProgress] = useState(0);
  const [servicesOpen, setServicesOpen] = useState(false);
  const headerRef = useRef(null);
  const servicesButtonRef = useRef(null);
  useEffect(() => {
    if (!servicesOpen) return;
    const dismiss = (event) => { if (!headerRef.current?.contains(event.target)) setServicesOpen(false); };
    const onKeyDown = (event) => { if (event.key === 'Escape') { setServicesOpen(false); servicesButtonRef.current?.focus(); } };
    document.addEventListener('pointerdown', dismiss);
    document.addEventListener('keydown', onKeyDown);
    return () => { document.removeEventListener('pointerdown', dismiss); document.removeEventListener('keydown', onKeyDown); };
  }, [servicesOpen]);
  useEffect(() => {
    const updateScrollProgress = () => {
      setScrollProgress(Math.min(window.scrollY / 820, 1));
      setItProgress(Math.max(0, Math.min((window.scrollY - 1050) / 520, 1)));
    };
    updateScrollProgress();
    const handleScroll = () => {
      setSelectedRoom(null);
      updateScrollProgress();
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    window.addEventListener('resize', updateScrollProgress);
    return () => {
      window.removeEventListener('scroll', handleScroll);
      window.removeEventListener('resize', updateScrollProgress);
    };
  }, []);
  useEffect(() => {
    const clearOnOutsideClick = (event) => {
      if (!event.target.closest('.office-room')) {
        setSelectedRoom(null);
      }
    };
    document.addEventListener('click', clearOnOutsideClick);
    return () => document.removeEventListener('click', clearOnOutsideClick);
  }, []);

  const officeStyle = { '--scroll-progress': scrollProgress, '--it-progress': itProgress };

  return <main className="page-shell">
    <header className="site-header" ref={headerRef}>
      <a className="brand" href="#top" aria-label="Enternet — pradžia"><img src={`${import.meta.env.BASE_URL}assets/enternet-logo.svg`} alt="Enternet" /></a>
      <nav aria-label="Pagrindinė navigacija">
        <button className="services-button" ref={servicesButtonRef} type="button" aria-expanded={servicesOpen} aria-controls="services-menu" onClick={() => setServicesOpen(open => !open)}><img src={asset('nav-services-icon.svg')} alt="" />Paslaugos</button>
        <div className="nav-links"><button className="nav-link" type="button">Ką sprendžiame</button><button className="nav-link" type="button">Projektai</button><button className="nav-link" type="button">Komanda</button><button className="nav-link" type="button">Įžvalgos</button><button className="nav-link" type="button">Kontaktai</button></div>
        <button className="contact-button" type="button"><img src={asset('nav-phone.svg')} alt="" />Susisiekti</button>
      </nav>
      <ServicesMenu open={servicesOpen} onClose={() => setServicesOpen(false)} />
    </header>

    <section className="hero" id="top" style={{ '--hero-background': `url("${asset('hero-background.svg')}")` }}>
      <div className="hero-copy">
        <h1>Viena komanda <span>visai jūsų verslo<br />sistemai</span></h1>
        <div className="hero-copy__content">
          <p>Svetainė, e. prekyba, matomumas, reklama, duomenys, automatizavimas ir IT turi veikti kartu. Pradėkime nuo problemos, kurią norite išspręsti.</p>
          <button className="hero-button" type="button">Sužinok daugiau <img src={asset('hero-arrow.svg')} alt="" /></button>
        </div>
      </div>
      <div className="office-wrap">
        <div className="office" style={officeStyle} aria-label="Interaktyvus Enternet biuro planas">
          <OfficeMaster selectedId={selectedRoom} onSelect={setSelectedRoom} itProgress={itProgress} />
          <aside className={`office-story ${itProgress >= .9 ? 'office-story--visible' : ''}`} aria-hidden={itProgress < .9}>
            <span className="office-story__eyebrow">Paslaugos / IT</span>
            <h2>IT kabinetas</h2>
            <p className="office-story__lead">Technologijos, kurios padeda verslui veikti sklandžiai kasdien.</p>
            <div className="office-story__services" aria-label="Pavyzdinės IT paslaugos">
              <div><span>01</span><div><h3>IT infrastruktūra</h3><p>Darbo vietų, tinklo ir sistemų paruošimas augančiai komandai.</p></div></div>
              <div><span>02</span><div><h3>Priežiūra ir pagalba</h3><p>Kasdienių trikdžių sprendimas ir nuosekli sistemų priežiūra.</p></div></div>
              <div><span>03</span><div><h3>Duomenų saugumas</h3><p>Prieigų, atsarginių kopijų ir svarbios informacijos apsauga.</p></div></div>
            </div>
            <small>Pavyzdinis prototipo turinys</small>
          </aside>
        </div>
      </div>
    </section>
  </main>;
}

createRoot(document.getElementById('root')).render(<App />);
