import type { Metadata } from "next";
import Link from "next/link";
import { PLATFORM_STATS } from "@/config/site";
import { FACULTIES } from "@/types";
import { PUBLISHED_EXAM_COUNTS } from "@/services/mocks/fixtures/exams";

/**
 * Page d'accueil — version originale du site statique (premier commit du
 * dépôt, `index.html` c7d4e4a), reconstruite en JSX et enrichie des seules
 * informations sur les nouvelles fonctionnalités apportées par la version
 * Next.js (bloc « Nouveautés » : 5 modes d'apprentissage, Classrooms,
 * compositions surveillées, marathon adaptatif, Campusly AI par import de
 * documents). Aucune photographie, comme l'originale.
 *
 * Adaptation au gabarit actuel, sans changer le contenu de l'originale :
 *  - l'en-tête et le pied de page restent ceux du site (logo actuel conservé) ;
 *    la barre de navigation et le pied d'origine ne sont donc pas repris ;
 *  - la section « connecté » (`loggedInDash`, masquée par JavaScript dans
 *    l'originale) n'est pas reprise : l'accès à l'espace se fait par le bouton
 *    « Mon espace » de l'en-tête actuel ;
 *  - les classes `guest-only` et les attributs `data-i18n` de l'originale
 *    disparaissent (ils ne servaient qu'au JavaScript de l'ancien site) ;
 *  - les liens `.html` deviennent les routes actuelles ;
 *  - les teintes violettes hors palette passent sur les jetons de marque
 *    (--brand-1, --accent, --success) pour la cohérence du design.
 *
 * Depuis l'ouverture : les chiffres du hero sont les compteurs réels de la
 * plateforme (`PLATFORM_STATS` : épreuves publiées de l'archive PAESE-UAC,
 * étudiants à 0 sans utilisateurs réels — le backend les alimentera), la
 * section « démo » de l'originale est retirée, l'ouverture se fait en
 * premier lieu pour la FLLAC (`OPENING_FACULTIES` dans `config/site.ts`),
 * et le nombre d'épreuves de chaque faculté est affiché plus bas
 * (`PUBLISHED_EXAM_COUNTS`, dérivé du catalogue publié).
 */
export const metadata: Metadata = {
  title: { absolute: "Campusly — Plateforme Académique UAC" },
  description:
    "Campusly - La plateforme académique des étudiants de l'UAC. Accédez aux anciennes épreuves, révisez avec l'IA.",
};

const FEATURES = [
  {
    tone: "blue",
    title: "Bibliothèque d'épreuves",
    desc: "Accédez à des centaines d'anciennes épreuves classées par faculté, département, semestre et année.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
        <path d="M6.5 2H20v20H6.5A2.5 2.5 0 0 1 4 19.5v-15A2.5 2.5 0 0 1 6.5 2z" />
      </svg>
    ),
  },
  {
    tone: "orange",
    title: "Recherche avancée",
    desc: "Filtrez les épreuves par faculté, département, semestre ou année en quelques secondes.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <circle cx="11" cy="11" r="8" />
        <line x1="21" y1="21" x2="16.65" y2="16.65" />
      </svg>
    ),
  },
  {
    tone: "green",
    title: "Révision assistée par IA",
    desc: "Révisez avec des quiz générés par intelligence artificielle et suivez votre progression.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <polyline points="22 12 18 12 15 21 9 3 6 12 2 12" />
      </svg>
    ),
  },
  {
    tone: "purple",
    title: "Application mobile (PWA)",
    desc: "Installez Campusly sur votre smartphone. Interface optimisée mobile.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="2" y="3" width="20" height="14" rx="2" />
        <line x1="8" y1="21" x2="16" y2="21" />
        <line x1="12" y1="17" x2="12" y2="21" />
      </svg>
    ),
  },
  {
    tone: "blue",
    title: "Contenu Premium",
    desc: "Débloquez des épreuves exclusives avec un abonnement à partir de 500 FCFA.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <rect x="3" y="11" width="18" height="11" rx="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </svg>
    ),
  },
  {
    tone: "orange",
    title: "Ouverture par faculté",
    desc: "Ouverture en premier lieu pour la FLLAC (Lettres & Langues) — les autres facultés de l'UAC ouvriront ensuite.",
    icon: (
      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
        <circle cx="9" cy="7" r="4" />
        <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
        <path d="M16 3.13a4 4 0 0 1 0 7.75" />
      </svg>
    ),
  },
];

/** Nouvelles fonctionnalités (version Next.js) ajoutées à la page d'origine. */
const NEW_FEATURES = [
  {
    icon: "fa-solid fa-layer-group",
    title: "5 modes d'apprentissage",
    desc: "QCM chronométré, questions-réponses, vrai/faux express, résumé pédagogique ou marathon adaptatif.",
    href: "/dashboard/revision",
    cta: "Essayer les modes",
  },
  {
    icon: "fa-solid fa-chalkboard-user",
    title: "Classrooms & Amphis",
    desc: "Les enseignants créent leurs classes, partagent les supports et suivent les rendus ; les étudiants rejoignent avec un code.",
    href: "/dashboard/classrooms",
    cta: "Ouvrir les Classrooms",
  },
  {
    icon: "fa-solid fa-stopwatch",
    title: "Compositions surveillées",
    desc: "Épreuves chronométrées en plein écran, remise d'une copie personnelle et correction validée par l'enseignant.",
    href: "/dashboard/compositions",
    cta: "Voir les compositions",
  },
  {
    icon: "fa-solid fa-chart-line",
    title: "Marathon adaptatif",
    desc: "Diagnostic par notion : le moteur cible vos points faibles et renforce les notions à retravailler jusqu'à maîtrise.",
    href: "/dashboard/revision",
    cta: "Lancer un entraînement",
  },
];

const AI_STEPS: Array<[string, string]> = [
  ["Importer un document", "cours magistral, TD, épreuve ou notes"],
  ["Analyser les concepts", "les notions clés du support sont dégagées"],
  ["Choisir les formats", "QCM, vrai/faux ou questions ouvertes"],
  ["Relire, puis s'entraîner", "chaque question reste modifiable avant le lancement"],
];

const STEPS = [
  { num: "01", title: "Créez votre compte", desc: "Inscrivez-vous avec votre matricule UAC en moins de deux minutes." },
  { num: "02", title: "Recherchez vos épreuves", desc: "Filtrez par faculté, département, semestre ou année." },
  { num: "03", title: "Révisez avec l'IA", desc: "Utilisez les quiz interactifs générés par IA pour tester vos connaissances." },
  { num: "04", title: "Suivez votre progression", desc: "Consultez vos statistiques et mesurez votre niveau avant les examens." },
];

const RECENT_EXAMS = [
  { name: "Algorithmique — S1", meta: "2023 · Examen final", tag: "↓", accent: false },
  { name: "Bases de Données — S3", meta: "2023 · Examen final", tag: "↓", accent: false },
  { name: "Réseaux Informatiques", meta: "2022 · Partiel", tag: "Premium", accent: true },
];

const PARTICLES = [
  { top: "20%", left: "15%", color: "#42A5F5", dur: "8s", op: 0.6 },
  { top: "60%", left: "80%", color: "#F57C00", dur: "10s", op: 0.5 },
  { top: "80%", left: "25%", color: "#F57C00", dur: "7s", op: 0.4 },
  { top: "35%", left: "70%", color: "#1565C0", dur: "9s", op: 0.3 },
  { top: "50%", left: "45%", color: "#F57C00", dur: "11s", op: 0.4 },
];

export default function HomePage() {
  return (
    <div className="home-orig">
      {/* Particules flottantes du hero d'origine */}
      <style>{`
        @keyframes particleFloat {
          0%,100% { transform: translateY(0) translateX(0); }
          25% { transform: translateY(-20px) translateX(10px); }
          50% { transform: translateY(-10px) translateX(-8px); }
          75% { transform: translateY(-25px) translateX(5px); }
        }
        .hero-badge { position: relative; }
        /* Les cartes d'origine utilisaient fade-up, révélé par
           l'IntersectionObserver de l'ancien site : sans lui, elles
           resteraient invisibles. On les affiche donc directement. */
        .fade-up { opacity: 1 !important; transform: none !important; }
        /* Hero : explicite les espacements de la carte « Épreuves
           récentes », que les échelles d'espacement actuelles écrasent. */
        .hero .hero-card { padding: 22px; animation: none; box-shadow: 0 24px 48px rgba(19,45,70,0.16); }
        .hero .hero-card-header { display: flex; align-items: center; gap: 12px; margin-bottom: 14px; }
        .hero .hero-card-icon { width: 40px; height: 40px; flex-shrink: 0; border-radius: 10px; }
        .hero .epreuve-item { display: flex; align-items: center; gap: 10px; padding: 10px 12px; margin-bottom: 8px; background: var(--surface); border: 1px solid var(--border); border-radius: var(--r-md); }
        .hero .epreuve-info { flex: 1; min-width: 0; }
        .hero .epreuve-dl { flex-shrink: 0; margin-left: auto; }
        .hero .hero-visual { min-width: 0; }
        .cta-section { padding: 80px 24px; }
        /* Cartes d'origine : leurs espacements utilisaient les anciens
           jetons --space-*, absents de l'échelle actuelle (padding tombé
           à zéro). Valeurs explicites, dans l'esprit de l'originale. */
        .features-grid .feature-card, .step-card, .pricing-card { padding: 26px; }
        .feature-icon { width: 48px; height: 48px; border-radius: 12px; display: flex; align-items: center; justify-content: center; margin-bottom: 16px; flex-shrink: 0; }
        .feature-title { font-size: 1.05rem; font-weight: 800; color: var(--text-1); margin-bottom: 8px; }
        .feature-desc { font-size: 0.9rem; color: var(--text-2); line-height: 1.6; }
        .pricing-duration { font-size: 0.8rem; font-weight: 700; letter-spacing: 0.08em; text-transform: uppercase; color: var(--text-3); margin-bottom: 8px; }
        .pricing-price { font-size: 2.2rem; font-weight: 800; color: var(--text-1); margin-bottom: 18px; }
        .pricing-price span { font-size: 0.9rem; font-weight: 600; color: var(--text-2); }
        .pricing-features { margin: 0 0 22px; padding: 0; list-style: none; display: flex; flex-direction: column; gap: 10px; }
        .pricing-features li { display: flex; align-items: flex-start; gap: 8px; font-size: 0.88rem; color: var(--text-2); }
        .pricing-features .check { color: var(--success); flex-shrink: 0; margin-top: 2px; }
        /* Mode sombre : le gabarit public force la palette claire,
           on redonne ici les jetons sombres utilis\u00e9s par l'originale
           (theme-dark.css \u00e0 l'\u00e9poque), limit\u00e9s \u00e0 cette page. */
        [data-theme="dark"] .home-orig {
          --text-1: #f5f7fa; --text-2: #c3cede; --text-3: #8fa3b8;
          --border: rgba(255,255,255,0.14); --border-2: rgba(255,255,255,0.22);
          --surface: #10283f; --surface-2: #1a344d; --bg: #071521; --bg-2: #0d2233;
          --grad-card: linear-gradient(145deg,#122c44,#0c1f31);
        }
        [data-theme="dark"] .home-orig .hero .hero-card { background: #10283f; border-color: rgba(255,255,255,0.16); }
        [data-theme="dark"] .home-orig .feature-icon { background: rgba(255,255,255,0.08); }
        [data-theme="dark"] .home-orig .cta-section { background: rgba(255,255,255,0.04); }
        [data-theme="dark"] .home-orig .hero-title,
        [data-theme="dark"] .home-orig .stat-number,
        [data-theme="dark"] .home-orig .section-title,
        [data-theme="dark"] .home-orig .cta-title { color: #f5f7fa; }
        [data-theme="dark"] .home-orig .section-tag { color: #c3cede; border-color: rgba(255,255,255,0.2); background: rgba(255,255,255,0.06); }
        /* Le titre et les stats d'origine sont en dégradé transparent :
           en sombre, ce dégradé devient illisible, on force le clair. */
        [data-theme="dark"] .home-orig .hero-title span,
        [data-theme="dark"] .home-orig .stat-number { background: none; -webkit-text-fill-color: #f5f7fa; color: #f5f7fa; }
      `}</style>

      {/* ───────────────────────── HERO ───────────────────────── */}
      <section className="hero">
        <div aria-hidden="true" style={{ position: "absolute", inset: 0, pointerEvents: "none", overflow: "hidden", zIndex: 0 }}>
          {PARTICLES.map((p, i) => (
            <div
              key={i}
              style={{
                position: "absolute", width: 3, height: 3, background: p.color, borderRadius: "50%",
                top: p.top, left: p.left, animation: `particleFloat ${p.dur} ease-in-out infinite`, opacity: p.op,
              }}
            />
          ))}
        </div>

        <div className="hero-content">
          <div className="hero-text">
            <div className="hero-badge">
              <i className="fa-solid fa-graduation-cap" aria-hidden="true" /> Université d&apos;Abomey-Calavi
            </div>
            <h1 className="hero-title">
              <span>La plateforme académique</span>
              <br />
              <span>des étudiants de l&apos;UAC</span>
            </h1>
            <p className="hero-desc">
              Accédez aux anciennes épreuves, révisez avec l&apos;intelligence artificielle et suivez votre progression.
            </p>
            <div className="hero-actions">
              <Link href="/dashboard/epreuves" className="btn btn-accent btn-lg">
                Consulter les épreuves
              </Link>
              <Link href="/auth?tab=register" className="btn btn-ghost btn-lg">
                Créer un compte
              </Link>
            </div>
            <div className="hero-stats">
              <div className="stat-item">
                <div className="stat-number">{PLATFORM_STATS.exams}</div>
                <div className="stat-label">Épreuves</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">{FACULTIES.length}</div>
                <div className="stat-label">Facultés</div>
              </div>
              <div className="stat-item">
                <div className="stat-number">{PLATFORM_STATS.students}</div>
                <div className="stat-label">Étudiants</div>
              </div>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 10, marginTop: 24 }}>
              <span style={{ color: "var(--text-2)", fontSize: "0.95rem" }} aria-hidden="true">
                <i className="fa-solid fa-graduation-cap" />
              </span>
              <p style={{ fontSize: "0.82rem", color: "var(--text-2)", margin: 0, lineHeight: 1.5 }}>
                Ouverture en premier lieu pour la{" "}
                <strong style={{ color: "var(--text-1)" }}>FLLAC</strong> — les autres facultés ouvriront ensuite.
              </p>
            </div>
          </div>

          <div className="hero-visual">
            <div className="hero-card">
              <div className="hero-card-header">
                <div className="hero-card-icon">
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" aria-hidden="true">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                  </svg>
                </div>
                <div>
                  <div className="hero-card-title">Épreuves récentes</div>
                  <div className="hero-card-sub">FAST — Informatique</div>
                </div>
              </div>
              {RECENT_EXAMS.map((exam) => (
                <div className="epreuve-item" key={exam.name}>
                  <div className="epreuve-icon">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                      <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                      <polyline points="14 2 14 8 20 8" />
                    </svg>
                  </div>
                  <div className="epreuve-info">
                    <div className="epreuve-name">{exam.name}</div>
                    <div className="epreuve-meta">{exam.meta}</div>
                  </div>
                  <span className="epreuve-dl" style={exam.accent ? { color: "var(--accent)" } : undefined}>
                    {exam.tag}
                  </span>
                </div>
              ))}
              <Link href="/dashboard/epreuves" className="btn btn-primary" style={{ width: "100%", marginTop: 16 }}>
                Voir toutes les épreuves
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ─────────── ÉPREUVES PAR FACULTÉ (compteurs réels) ─────────── */}
      <section className="section" id="epreuves-par-faculte" style={{ paddingTop: 0 }}>
        <div className="section-center">
          <span className="section-tag">Bibliothèque</span>
          <h2 className="section-title">
            Les épreuves, <span>faculté par faculté</span>
          </h2>
          <p className="section-desc">
            Nombre d&apos;épreuves publiées pour chacune des facultés et instituts de l&apos;UAC,
            d&apos;après l&apos;archive officielle PAESE-UAC. La FLLAC rejoindra la bibliothèque dès le
            dépôt de ses annales.
          </p>
        </div>
        <div className="grid-4" style={{ maxWidth: 1200, margin: "0 auto", padding: "0 5%" }}>
          {FACULTIES.map((faculty) => {
            const count = PUBLISHED_EXAM_COUNTS[faculty.code];
            const tile = (
              <>
                <div className="feature-icon blue" style={{ marginBottom: 12 }}>
                  <span style={{ fontWeight: 800, fontSize: "0.72rem" }}>{faculty.code}</span>
                </div>
                <div style={{ fontSize: "1.6rem", fontWeight: 900, color: "var(--text-1)", lineHeight: 1.1 }}>
                  {count}
                </div>
                <div style={{ fontSize: "0.78rem", color: "var(--text-2)", margin: "2px 0 6px" }}>
                  épreuves publiées
                </div>
                <h3 style={{ fontSize: "0.86rem", fontWeight: 800, color: "var(--text-1)", margin: 0, lineHeight: 1.35 }}>
                  {faculty.label}
                </h3>
              </>
            );
            const style = { display: "flex", flexDirection: "column" as const, textDecoration: "none" };
            return count > 0 ? (
              <Link key={faculty.code} href={`/dashboard/epreuves?faculte=${faculty.code}`} className="card" style={style}>
                {tile}
              </Link>
            ) : (
              <div key={faculty.code} className="card" style={style}>
                {tile}
              </div>
            );
          })}
        </div>
      </section>

      {/* ──────────────────── FONCTIONNALITÉS (origine) ──────────────────── */}
      <section className="section" id="features">
        <div className="section-center">
          <span className="section-tag">Fonctionnalités</span>
          <h2 className="section-title">
            Tout ce dont vous avez besoin pour <span>réussir</span>
          </h2>
          <p className="section-desc">
            Une plateforme conçue pour les étudiants de l&apos;UAC, avec des outils académiques modernes.
          </p>
        </div>
        <div className="features-grid">
          {FEATURES.map((f) => (
            <div className="feature-card fade-up" key={f.title}>
              <div className={`feature-icon ${f.tone}`} aria-hidden="true">
                {f.icon}
              </div>
              <div className="feature-title">{f.title}</div>
              <p className="feature-desc">{f.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ───── NOUVEAUTÉS : les nouvelles fonctionnalités (version Next.js) ───── */}
      <section className="section" id="nouveautes" style={{ paddingTop: 0 }}>
        <div className="section-center">
          <span className="section-tag">Nouveautés</span>
          <h2 className="section-title">
            De nouvelles fonctionnalités pour <span>aller plus loin</span>
          </h2>
          <p className="section-desc">
            Classrooms, compositions surveillées, entraînements adaptatifs : ce que Campusly a ajouté
            depuis sa première version.
          </p>
        </div>

        <div className="grid-4" style={{ maxWidth: 1200, margin: "0 auto", padding: "0 5%" }}>
          {NEW_FEATURES.map((f) => (
            <div className="card" key={f.title} style={{ display: "flex", flexDirection: "column" }}>
              <div className="feature-icon blue" style={{ marginBottom: 12 }} aria-hidden="true">
                <i className={f.icon} />
              </div>
              <h3 style={{ fontSize: "0.98rem", fontWeight: 800, color: "var(--text-1)", marginBottom: 6 }}>{f.title}</h3>
              <p style={{ fontSize: "0.84rem", color: "var(--text-2)", lineHeight: 1.55, margin: "0 0 14px" }}>{f.desc}</p>
              <Link
                href={f.href}
                style={{
                  marginTop: "auto", fontSize: "0.82rem", fontWeight: 700, color: "var(--brand-1)",
                  textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 6,
                }}
              >
                {f.cta} <i className="fa-solid fa-arrow-right" aria-hidden="true" />
              </Link>
            </div>
          ))}
        </div>

        {/* Campusly AI par import de documents */}
        <div
          id="campusly-ai"
          style={{
            maxWidth: 1200, margin: "28px auto 0", padding: "0 5%",
          }}
        >
          <div
            style={{
              background: "var(--grad-card)", border: "1px solid var(--border)", borderRadius: "var(--r-xl)",
              padding: "26px 28px", position: "relative", overflow: "hidden",
            }}
          >
            <div style={{ position: "absolute", top: 0, left: 0, right: 0, height: 3, background: "var(--grad-brand)" }} aria-hidden="true" />
            <div style={{ display: "flex", alignItems: "flex-start", gap: 14, flexWrap: "wrap" }}>
              <span style={{ fontSize: "1.5rem", color: "var(--brand-1)", marginTop: 2 }} aria-hidden="true">
                <i className="fa-solid fa-brain" />
              </span>
              <div style={{ flex: "1 1 320px" }}>
                <h3 style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--text-1)", marginBottom: 6 }}>
                  Campusly AI — vos cours deviennent des exercices
                </h3>
                <p style={{ fontSize: "0.9rem", color: "var(--text-2)", lineHeight: 1.65, margin: 0 }}>
                  Importez vos supports (cours, TD, épreuves, notes) : l&apos;IA en extrait les concepts clés et
                  génère des entraînements multi-formats que vous relisez et corrigez avant de les lancer.
                  Vos documents restent privés, jamais publiés sans votre accord.
                </p>
              </div>
            </div>
            <div
              style={{
                display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(210px,1fr))", gap: 12, marginTop: 20,
              }}
            >
              {AI_STEPS.map(([title, detail], i) => (
                <div key={title} style={{ display: "flex", alignItems: "flex-start", gap: 10 }}>
                  <span
                    aria-hidden="true"
                    style={{
                      width: 26, height: 26, borderRadius: "50%", background: "var(--grad-brand)", color: "#fff",
                      display: "flex", alignItems: "center", justifyContent: "center", fontSize: "0.72rem",
                      fontWeight: 800, flexShrink: 0,
                    }}
                  >
                    {i + 1}
                  </span>
                  <span style={{ fontSize: "0.84rem", color: "var(--text-1)", lineHeight: 1.45 }}>
                    <strong>{title}</strong>
                    <br />
                    <span style={{ color: "var(--text-2)" }}>{detail}</span>
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ──────────────────── COMMENT ÇA MARCHE (origine) ──────────────────── */}
      <section className="section" id="how-it-works">
        <div className="section-center">
          <span className="section-tag">Processus</span>
          <h2 className="section-title">
            Comment <span>ça marche</span>
          </h2>
          <p className="section-desc">En quatre étapes simples, accédez à toutes les ressources dont vous avez besoin.</p>
        </div>
        <div className="steps-grid">
          {STEPS.map((s) => (
            <div className="step-card fade-up" key={s.num}>
              <div className="step-number">{s.num}</div>
              <div className="step-title">{s.title}</div>
              <p className="step-desc">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ──────────────────── TARIFS (origine) ──────────────────── */}
      <section className="section pricing-section" id="pricing">
        <div className="section-center">
          <span className="section-tag">Tarifs</span>
          <h2 className="section-title">
            Des tarifs <span>accessibles</span> pour tous
          </h2>
          <p className="section-desc">Commencez gratuitement. Passez Premium pour débloquer l&apos;intégralité du contenu.</p>
        </div>
        <div className="pricing-grid">
          <div className="pricing-card fade-up">
            <div className="pricing-duration">Gratuit</div>
            <div className="pricing-price">
              0 <span>FCFA</span>
            </div>
            <ul className="pricing-features">
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Accès aux épreuves gratuites</li>
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Recherche et filtres</li>
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Favoris et historique</li>
              <li className="disabled">Épreuves Premium</li>
              <li className="disabled">Quiz IA illimités</li>
            </ul>
            <Link href="/auth?tab=register" className="btn btn-outline" style={{ width: "100%" }}>
              Commencer gratuitement
            </Link>
          </div>
          <div className="pricing-card fade-up">
            <div className="pricing-duration">1 Semaine</div>
            <div className="pricing-price">
              500 <span>FCFA</span>
            </div>
            <ul className="pricing-features">
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Tout du plan gratuit</li>
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Accès illimité Premium</li>
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Quiz IA illimités</li>
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Suivi de progression</li>
              <li className="disabled">Support prioritaire</li>
            </ul>
            <Link href="/auth?tab=register" className="btn btn-outline" style={{ width: "100%" }}>
              Choisir ce plan
            </Link>
          </div>
          <div className="pricing-card popular fade-up">
            <div className="popular-badge">Recommandé</div>
            <div className="pricing-duration">1 Mois</div>
            <div className="pricing-price">
              1 500 <span>FCFA</span>
            </div>
            <ul className="pricing-features">
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Tout du plan gratuit</li>
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Accès illimité Premium</li>
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Quiz IA illimités</li>
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Suivi de progression</li>
              <li><span className="check"><i className="fa-solid fa-check" aria-hidden="true" /></span> Support prioritaire</li>
            </ul>
            <Link href="/auth?tab=register" className="btn btn-primary" style={{ width: "100%" }}>
              Choisir ce plan
            </Link>
          </div>
        </div>
      </section>

      {/* ──────────────────── CTA (origine) ──────────────────── */}
      <section className="cta-section">
        <h2 className="cta-title">Prêt à optimiser vos révisions ?</h2>
        <p className="cta-desc">Rejoignez des milliers d&apos;étudiants de l&apos;UAC qui utilisent Campusly pour préparer leurs examens.</p>
        <div className="cta-actions">
          <Link href="/auth?tab=register" className="btn btn-accent btn-lg">
            Créer un compte gratuit
          </Link>
          <Link href="/dashboard/epreuves" className="btn btn-ghost btn-lg">
            Consulter les épreuves
          </Link>
        </div>
      </section>
    </div>
  );
}
