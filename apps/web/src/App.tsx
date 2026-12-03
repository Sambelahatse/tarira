import { useMemo, useState } from "react";
import {
  Activity, Bell, BookOpen, CalendarDays, ChevronDown, ChevronLeft, ChevronRight,
  CircleHelp, Command, Crown, Ellipsis, Filter, GitBranch, Globe2, Home,
  Image, Languages, LayoutDashboard, LockKeyhole, LogOut, Menu, MessageCircle,
  Plus, Search, Settings, ShieldCheck, Sparkles, TreeDeciduous, Users, X,
} from "lucide-react";
import { activities, events, families, people } from "./data/mock";

type Page = "overview" | "tree" | "people" | "events" | "media" | "activity";
type Locale = "fr" | "mg";

const copy = {
  fr: {
    overview: "Vue d'ensemble", tree: "Arbre généalogique", people: "Personnes", events: "Événements",
    media: "Galerie", activity: "Activité", family: "Ma famille", workspace: "ESPACE FAMILIAL",
    welcome: "Bonjour, Mika 👋", subtitle: "Voici ce qui se passe dans votre famille aujourd'hui.",
    peopleCount: "Personnes dans l'arbre", members: "Membres actifs", eventsCount: "Événements à venir",
    pending: "À examiner", quick: "Accès rapide", viewTree: "Explorer l'arbre", addPerson: "Ajouter une personne",
    invite: "Inviter un membre", seeAll: "Tout voir", recent: "Activité récente", upcoming: "À venir",
    visibility: "Confidentialité respectée", visibilityText: "Vous voyez uniquement les informations auxquelles votre rôle vous donne accès.",
    search: "Rechercher une personne, un événement…", new: "Nouveau", admin: "Administrateur",
    allPeople: "Toutes les personnes", searchPeople: "Rechercher dans la famille…", name: "Nom",
    relation: "Lien familial", birth: "Naissance", access: "Visibilité", actions: "Actions",
    treeTitle: "L'histoire de votre famille", treeText: "Chaque branche raconte une histoire. Explorez vos liens familiaux.",
    generations: "3 générations affichées", center: "Centrer l'arbre", filter: "Filtres",
    empty: "Aucun résultat", cancel: "Annuler", save: "Enregistrer", firstName: "Prénom et nom",
    birthYear: "Année de naissance", addTitle: "Ajouter une personne", demo: "Données de démonstration",
    demoText: "Les informations affichées sont fictives. Aucun compte ni aucune donnée réelle n'est connecté.",
  },
  mg: {
    overview: "Topimaso", tree: "Hazo tetiarana", people: "Olona", events: "Hetsika",
    media: "Sary", activity: "Fifanavaozana", family: "Ny fianakaviako", workspace: "TOERAM-PIASANA",
    welcome: "Manao ahoana, Mika 👋", subtitle: "Ity ny zava-mitranga ao amin'ny fianakavianao androany.",
    peopleCount: "Olona ao amin'ny tetiarana", members: "Mpikambana mavitrika", eventsCount: "Hetsika ho avy",
    pending: "Miandry fanamarinana", quick: "Fidirana haingana", viewTree: "Hijery ny tetiarana", addPerson: "Hanampy olona",
    invite: "Hanasa mpikambana", seeAll: "Hijery daholo", recent: "Fifanavaozana farany", upcoming: "Ho avy",
    visibility: "Voaaro ny tsiambaratelo", visibilityText: "Ny fampahalalana azonao jerena ihany no aseho.",
    search: "Hitady olona, hetsika…", new: "Vaovao", admin: "Mpitantana",
    allPeople: "Ny olona rehetra", searchPeople: "Hitady ao amin'ny fianakaviana…", name: "Anarana",
    relation: "Fifandraisana", birth: "Teraka", access: "Fahitana", actions: "Asa",
    treeTitle: "Ny tantaran'ny fianakavianao", treeText: "Mitantara ny tantarany ny sampana tsirairay.",
    generations: "Taranaka 3 aseho", center: "Hampifantoka", filter: "Sivana",
    empty: "Tsy misy valiny", cancel: "Aoka ihany", save: "Tehirizina", firstName: "Anarana sy fanampiny",
    birthYear: "Taona nahaterahana", addTitle: "Hanampy olona", demo: "Angona santionany",
    demoText: "Angona noforonina ireo aseho eto. Tsy misy kaonty na angona tena izy mifandray.",
  },
};

function Avatar({ initials, tone = "sage", small = false }: { initials: string; tone?: string; small?: boolean }) {
  return <span className={`avatar ${tone} ${small ? "avatar-small" : ""}`}>{initials}</span>;
}

function App() {
  const [page, setPage] = useState<Page>("overview");
  const [locale, setLocale] = useState<Locale>("fr");
  const [familyId, setFamilyId] = useState("andrian");
  const [familyOpen, setFamilyOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [showAdd, setShowAdd] = useState(false);
  const [newName, setNewName] = useState("");
  const [newYear, setNewYear] = useState("");
  const [localPeople, setLocalPeople] = useState(people);
  const [mobileNav, setMobileNav] = useState(false);
  const t = copy[locale];
  const family = families.find((item) => item.id === familyId)!;
  const filteredPeople = useMemo(() => localPeople.filter((person) => person.name.toLowerCase().includes(query.toLowerCase())), [localPeople, query]);

  const navItems: { id: Page; label: string; icon: typeof Home }[] = [
    { id: "overview", label: t.overview, icon: LayoutDashboard },
    { id: "tree", label: t.tree, icon: GitBranch },
    { id: "people", label: t.people, icon: Users },
    { id: "events", label: t.events, icon: CalendarDays },
    { id: "media", label: t.media, icon: Image },
    { id: "activity", label: t.activity, icon: Activity },
  ];

  const addPerson = () => {
    if (!newName.trim()) return;
    const names = newName.trim().split(/\s+/);
    setLocalPeople((current) => [...current, {
      id: crypto.randomUUID(), name: newName.trim(), role: "Nouveau membre",
      born: newYear || "—", initials: names.slice(0, 2).map((part) => part[0]).join("").toUpperCase(),
      tone: "mint", visibility: "ADMINS_ONLY",
    }]);
    setNewName(""); setNewYear(""); setShowAdd(false); setPage("people");
  };

  return (
    <div className="app-shell">
      <aside className={`sidebar ${mobileNav ? "sidebar-open" : ""}`}>
        <div className="brand"><span className="brand-mark"><TreeDeciduous size={23} strokeWidth={1.8} /></span><span>tarira<span className="brand-dot">.</span></span><button className="icon-btn sidebar-close" onClick={() => setMobileNav(false)} aria-label="Fermer"><X size={18}/></button></div>
        <div className="family-switch-wrap">
          <span className="eyebrow">{t.workspace}</span>
          <button className="family-switch" onClick={() => setFamilyOpen(!familyOpen)}>
            <span className="family-emblem">A</span><span className="family-switch-copy"><strong>{family.name}</strong><small>{family.members} membres</small></span><ChevronDown size={16}/>
          </button>
          {familyOpen && <div className="family-menu">{families.map((item) => <button key={item.id} onClick={() => { setFamilyId(item.id); setFamilyOpen(false); }}><span className="family-emblem">{item.name[7] || "F"}</span><span>{item.name}</span>{item.id === familyId && <span className="selected-dot"/>}</button>)}<button className="create-family" onClick={() => setFamilyOpen(false)}><Plus size={15}/> Créer une famille</button></div>}
        </div>
        <span className="eyebrow nav-eyebrow">MENU</span>
        <nav className="main-nav">{navItems.map(({ id, label, icon: Icon }) => <button key={id} className={`nav-item ${page === id ? "active" : ""}`} onClick={() => { setPage(id); setMobileNav(false); }}><Icon size={18}/><span>{label}</span>{id === "activity" && <i className="nav-pip"/>}</button>)}</nav>
        <div className="sidebar-bottom">
          <div className="plan-card"><div className="plan-icon"><Crown size={16}/></div><strong>Offre Découverte</strong><p>Votre histoire mérite de grandir.</p><button onClick={() => setPage("overview")}>Découvrir Premium <ChevronRight size={14}/></button></div>
          <button className="nav-item muted"><Settings size={18}/><span>Paramètres</span></button>
          <button className="nav-item muted"><CircleHelp size={18}/><span>Aide & support</span></button>
          <div className="profile-row"><Avatar initials="MA" tone="lavender"/><span className="profile-copy"><strong>Mika Andrian</strong><small>{t.admin}</small></span><button className="icon-btn" aria-label="Options du compte"><Ellipsis size={19}/></button></div>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <button className="icon-btn mobile-menu" onClick={() => setMobileNav(true)} aria-label="Ouvrir le menu"><Menu size={20}/></button>
          <div className="breadcrumb"><span>Famille</span><ChevronRight size={14}/><strong>{navItems.find((n) => n.id === page)?.label ?? t.overview}</strong></div>
          <div className="top-actions">
            <label className="global-search"><Search size={17}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.search}/><kbd>⌘ K</kbd></label>
            <button className="language-btn" onClick={() => setLocale(locale === "fr" ? "mg" : "fr")} title="Changer la langue"><Globe2 size={17}/><span>{locale.toUpperCase()}</span></button>
            <button className="icon-btn notification-btn" aria-label="Notifications"><Bell size={19}/><i/></button>
            <Avatar initials="MA" tone="lavender" small/>
          </div>
        </header>

        <div className="content">
          {page === "overview" && <Overview t={t} family={family} setPage={setPage} onAdd={() => setShowAdd(true)} />}
          {page === "people" && <PeoplePage t={t} people={filteredPeople} query={query} setQuery={setQuery} onAdd={() => setShowAdd(true)} />}
          {page === "tree" && <TreePage t={t} />}
          {page === "events" && <EventsPage t={t} />}
          {page === "media" && <MediaPage />}
          {page === "activity" && <ActivityPage />}
        </div>
      </main>

      {showAdd && <div className="modal-backdrop" onClick={() => setShowAdd(false)}><section className="modal" onClick={(e) => e.stopPropagation()}><div className="modal-head"><div><span className="eyebrow">FAMILLE ANDRIAN</span><h2>{t.addTitle}</h2></div><button className="icon-btn" onClick={() => setShowAdd(false)}><X size={19}/></button></div><label className="field-label">{t.firstName}<input autoFocus value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="Ex. Rakoto Jean"/></label><label className="field-label">{t.birthYear}<input value={newYear} onChange={(e) => setNewYear(e.target.value)} placeholder="Ex. 1985" inputMode="numeric"/></label><div className="privacy-note"><LockKeyhole size={16}/><span>La visibilité initiale sera réservée aux administrateurs.</span></div><div className="modal-actions"><button className="btn-secondary" onClick={() => setShowAdd(false)}>{t.cancel}</button><button className="btn-primary" onClick={addPerson} disabled={!newName.trim()}><Plus size={16}/>{t.save}</button></div></section></div>}
      <div className="demo-ribbon"><Sparkles size={13}/><span>{t.demo}</span><span className="demo-divider"/> {t.demoText}</div>
    </div>
  );
}

function PageHeading({ eyebrow, title, subtitle, action }: { eyebrow: string; title: string; subtitle: string; action?: React.ReactNode }) {
  return <div className="page-heading"><div><span className="eyebrow">{eyebrow}</span><h1>{title}</h1><p>{subtitle}</p></div>{action}</div>;
}

function Overview({ t, family, setPage, onAdd }: { t: typeof copy.fr; family: typeof families[number]; setPage: (page: Page) => void; onAdd: () => void }) {
  return <>
    <PageHeading eyebrow="MARDI 03 DÉCEMBRE 2026" title={t.welcome} subtitle={t.subtitle} action={<button className="btn-primary" onClick={onAdd}><Plus size={17}/>{t.addPerson}</button>}/>
    <div className="stats-grid">
      <Stat icon={Users} label={t.peopleCount} value={String(family.people)} trend="+12 ce mois" tone="green"/>
      <Stat icon={UserIcon} label={t.members} value={String(family.members)} trend="2 administrateurs" tone="blue"/>
      <Stat icon={CalendarDays} label={t.eventsCount} value="03" trend="Prochain : 14 déc." tone="amber"/>
      <Stat icon={MessageCircle} label={t.pending} value="02" trend="À valider par vous" tone="violet"/>
    </div>
    <div className="overview-grid">
      <section className="panel tree-preview"><div className="panel-heading"><div><span className="eyebrow">VOTRE PATRIMOINE</span><h2>{t.treeTitle}</h2></div><button className="text-action" onClick={() => setPage("tree")}>{t.seeAll}<ChevronRight size={15}/></button></div><MiniTree/><div className="tree-preview-foot"><span><span className="legend-dot green-dot"/> 3 générations</span><span><Users size={14}/> 126 personnes</span><button onClick={() => setPage("tree")}>{t.viewTree}<ChevronRight size={14}/></button></div></section>
      <section className="panel activity-panel"><div className="panel-heading"><div><span className="eyebrow">LA VIE DE VOTRE FAMILLE</span><h2>{t.recent}</h2></div><button className="icon-btn" onClick={() => setPage("activity")}><Ellipsis size={19}/></button></div><div className="activity-list">{activities.map((item) => <div className="activity-item" key={item.title}><Avatar initials={item.initials} tone={item.tone} small/><div className="activity-copy"><p><strong>{item.title}</strong> {item.action} <b>{item.target}</b></p><small>{item.time}</small></div></div>)}</div><button className="panel-bottom-link" onClick={() => setPage("activity")}>{t.seeAll}<ChevronRight size={14}/></button></section>
      <section className="panel events-panel"><div className="panel-heading"><div><span className="eyebrow">CALENDRIER FAMILIAL</span><h2>{t.upcoming}</h2></div><button className="text-action" onClick={() => setPage("events")}>{t.seeAll}<ChevronRight size={15}/></button></div><div className="event-list">{events.slice(0, 2).map((event) => <div className="event-row" key={event.title}><div className="event-date"><strong>{event.date}</strong><small>{event.month}</small></div><div><strong>{event.title}</strong><small>{event.detail}</small></div><ChevronRight size={16}/></div>)}</div></section>
      <section className="privacy-card"><div className="privacy-icon"><ShieldCheck size={21}/></div><div><strong>{t.visibility}</strong><p>{t.visibilityText}</p></div><ChevronRight size={18}/></section>
    </div>
  </>;
}

function Stat({ icon: Icon, label, value, trend, tone }: { icon: typeof Users; label: string; value: string; trend: string; tone: string }) {
  return <div className="stat-card"><div className={`stat-icon ${tone}`}><Icon size={19}/></div><span>{label}</span><strong>{value}</strong><small>{trend}</small></div>;
}
function UserIcon(props: React.ComponentProps<typeof Users>) { return <Users {...props}/>; }

function MiniTree() {
  return <div className="mini-tree"><div className="tree-branch top-branch"><PersonNode initials="JA" name="Jean Andrian" tone="sage"/><PersonNode initials="MR" name="Marie Razafy" tone="rose"/></div><div className="tree-lines"><span/><span/><i/></div><div className="tree-branch mid-branch"><PersonNode initials="HA" name="Hery Andrian" tone="blue"/><PersonNode initials="V" name="Voahirana" tone="peach"/></div><div className="tree-lines lower"><span/><span/><i/></div><div className="tree-branch bottom-branch"><PersonNode initials="MA" name="Mika Andrian" tone="lavender"/><PersonNode initials="FA" name="Fara Andrian" tone="mint"/></div></div>;
}
function PersonNode({ initials, name, tone }: { initials: string; name: string; tone: string }) { return <div className="person-node"><Avatar initials={initials} tone={tone}/><span>{name}</span></div>; }

function PeoplePage({ t, people: rows, query, setQuery, onAdd }: { t: typeof copy.fr; people: typeof people; query: string; setQuery: (value: string) => void; onAdd: () => void }) {
  return <><PageHeading eyebrow="ANNUAIRE FAMILIAL" title={t.allPeople} subtitle="Retrouvez et gérez les personnes de votre arbre." action={<button className="btn-primary" onClick={onAdd}><Plus size={17}/>{t.addPerson}</button>}/><section className="panel table-panel"><div className="table-toolbar"><label className="table-search"><Search size={16}/><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPeople}/></label><button className="btn-secondary"><Filter size={15}/>{t.filter}</button><span className="result-count">{rows.length} personnes</span></div><div className="table-scroll"><table><thead><tr><th>{t.name}</th><th>{t.relation}</th><th>{t.birth}</th><th>{t.access}</th><th/></tr></thead><tbody>{rows.map((person) => <tr key={person.id}><td><div className="table-person"><Avatar initials={person.initials} tone={person.tone} small/><strong>{person.name}</strong></div></td><td>{person.role}</td><td>{person.born}{person.died ? ` – ${person.died}` : ""}</td><td><span className={`visibility-tag ${person.visibility.toLowerCase()}`}><LockKeyhole size={12}/>{person.visibility === "ADMINS_ONLY" ? "Admins" : person.visibility === "SELECTED_MEMBERS" ? "Sélection" : "Famille"}</span></td><td><button className="icon-btn"><Ellipsis size={18}/></button></td></tr>)}</tbody></table>{rows.length === 0 && <div className="empty-state">{t.empty}</div>}</div></section></>;
}

function TreePage({ t }: { t: typeof copy.fr }) {
  return <><PageHeading eyebrow="VISUALISATION GÉNÉALOGIQUE" title={t.treeTitle} subtitle={t.treeText} action={<button className="btn-secondary"><Filter size={15}/>{t.filter}</button>}/><section className="panel full-tree-panel"><div className="tree-toolbar"><span className="tree-status"><span className="legend-dot green-dot"/>{t.generations}</span><button className="btn-secondary"><Plus size={15}/> Ajouter une branche</button></div><div className="full-tree"><div className="generation"><PersonCard initials="JA" name="Jean Andrian" dates="1932 — 2011" tone="sage"/><PersonCard initials="MR" name="Marie Razafy" dates="1938 — 2018" tone="rose"/></div><div className="connector-row"><i/><i/></div><div className="generation"><PersonCard initials="HA" name="Hery Andrian" dates="1962 —" tone="blue"/><PersonCard initials="V" name="Voahirana" dates="1967 —" tone="peach"/></div><div className="connector-row"><i/><i/></div><div className="generation"><PersonCard initials="MA" name="Mika Andrian" dates="1995 —" tone="lavender"/><PersonCard initials="FA" name="Fara Andrian" dates="1998 —" tone="mint"/></div></div></section></>;
}
function PersonCard({ initials, name, dates, tone }: { initials: string; name: string; dates: string; tone: string }) { return <div className="person-card"><Avatar initials={initials} tone={tone}/><div><strong>{name}</strong><small>{dates}</small></div><button className="icon-btn"><Ellipsis size={17}/></button></div>; }

function EventsPage({ t }: { t: typeof copy.fr }) {
  return <><PageHeading eyebrow="MÉMOIRE FAMILIALE" title={t.events} subtitle="Les dates et les moments importants de votre famille." action={<button className="btn-primary"><Plus size={16}/>Ajouter un événement</button>}/><div className="event-page-grid">{events.map((event) => <div className="panel event-card" key={event.title}><div className="event-date large"><strong>{event.date}</strong><small>{event.month}</small></div><div><span className="eyebrow">ÉVÉNEMENT FAMILIAL</span><h3>{event.title}</h3><p>{event.detail}</p></div><button className="icon-btn"><Ellipsis size={18}/></button></div>)}</div></>;
}
function MediaPage() { return <><PageHeading eyebrow="SOUVENIRS PARTAGÉS" title="Galerie familiale" subtitle="Les photos et documents qui racontent votre histoire." action={<button className="btn-primary"><Plus size={16}/>Ajouter un média</button>}/><div className="media-placeholder"><div><Image size={30}/><h3>Votre galerie prend forme</h3><p>Les médias de démonstration seront ajoutés dans une prochaine étape.</p></div></div></>; }
function ActivityPage() { return <><PageHeading eyebrow="JOURNAL DE FAMILLE" title="Activité récente" subtitle="Suivez les contributions et les nouveautés de votre famille."/><section className="panel activity-full">{activities.map((item) => <div className="activity-item" key={item.title}><Avatar initials={item.initials} tone={item.tone}/><div className="activity-copy"><p><strong>{item.title}</strong> {item.action} <b>{item.target}</b></p><small>{item.time}</small></div></div>)}</section></>; }

export default App;
