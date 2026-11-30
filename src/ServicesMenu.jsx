const groups = [
  { title: 'Svetainių kūrimas', icon: 'window', items: [['Verslo svetainės','window'], ['E. parduotuvės','cart'], ['Svetainių dizainas ir UX','design'], ['Atnaujinimas ir optimizavimas','bolt'], ['Portfolio','grid']] },
  { title: 'Individualūs verslo sprendimai', icon: 'list', items: [['B2B platformos','users'], ['Klientų savitarnos sistemos','user'], ['Intranetas darbuotojams','building'], ['Registracijų ir užsakymų sistemos','calendar'], ['Individualios sistemos','grid']] },
  { title: 'SEO ir matomumas paieškoje', icon: 'search', items: [['SEO paslaugos','search'], ['Local SEO','pin'], ['GEO paslaugos','compass'], ['Išorinis SEO','link'], ['SEO auditai ir analizė','list']] },
  { title: 'Skaitmeninė reklama', icon: 'chart', items: [['Reklama e. parduotuvėms','cart'], ['Reklama užklausoms ir B2B','target'], ['Reklamos kanalai','megaphone'], ['Analitika ir konversijų sekimas','chart'], ['Paskyrų auditai ir gerinimas','list']] },
];

const paths = {
  window: <><rect x="3" y="4" width="18" height="14" rx="2"/><path d="M3 8h18M8 21h8m-4-3v3"/></>,
  cart: <><path d="M3 4h2l2 10h11l2-7H6"/><circle cx="9" cy="19" r="1"/><circle cx="17" cy="19" r="1"/></>,
  design: <><path d="M4 20 9 4l11 8-16 8Zm5-16 2 8 9 0"/></>, bolt: <path d="m13 2-9 12h7l-1 8 10-12h-7l0-8Z"/>,
  grid: <><rect x="4" y="4" width="6" height="6" rx="1"/><rect x="14" y="4" width="6" height="6" rx="1"/><rect x="4" y="14" width="6" height="6" rx="1"/><rect x="14" y="14" width="6" height="6" rx="1"/></>,
  list: <><rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/></>,
  users: <><circle cx="9" cy="8" r="3"/><circle cx="17" cy="9" r="2"/><path d="M3 19c0-4 2-6 6-6s6 2 6 6m1-5c3 0 5 2 5 5"/></>,
  user: <><circle cx="12" cy="7" r="4"/><path d="M4 21c0-5 3-8 8-8s8 3 8 8"/></>,
  building: <><path d="M5 21V3h10v18M15 9h4v12M8 7h3M8 11h3M8 15h3"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4m10-4v4M3 10h18m-13 4h3m-3 3h7"/></>,
  search: <><circle cx="10" cy="10" r="6"/><path d="m15 15 5 5M10 7v6M7 10h6"/></>,
  pin: <><path d="M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0Z"/><circle cx="12" cy="10" r="2"/></>,
  compass: <><circle cx="12" cy="12" r="9"/><path d="m15 9-2 5-5 2 2-5 5-2Z"/></>,
  link: <><path d="m9 15 6-6M8 11l-2 2a4 4 0 0 0 6 6l2-2m2-4 2-2a4 4 0 0 0-6-6l-2 2"/></>,
  target: <><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/></>,
  megaphone: <><path d="M3 10v4h4l10 4V6L7 10H3Zm4 4 2 6h3l-2-5m10-6v6"/></>,
  chart: <><path d="M4 20h16M7 17v-5m5 5V5m5 12V9"/></>,
};

function Icon({ name }) {
  return <span className="services-menu__icon"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{paths[name]}</svg></span>;
}

export function ServicesMenu({ open, onClose }) {
  return <div id="services-menu" className={`services-menu${open ? ' is-open' : ''}`} inert={!open} aria-hidden={!open}>
    <div className="services-menu__grid">{groups.map(group => <section className="services-menu__group" key={group.title}>
      <h2><Icon name={group.icon}/>{group.title}</h2>
      <ul>{group.items.map(([label, icon]) => <li key={label}><button type="button" onClick={onClose}><Icon name={icon}/><span>{label}</span><span className="services-menu__arrow" aria-hidden="true">›</span></button></li>)}</ul>
    </section>)}</div>
    <div className="services-menu__footer"><p>Nežinote, nuo ko pradėti? Padėsime pasirinkti tinkamiausią kryptį.</p><button type="button" onClick={onClose}>Gauti konsultaciją</button></div>
  </div>;
}
