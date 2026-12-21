import type { Metadata } from "next";
import Link from "next/link";
import { cormorant, instrumentSans } from "@/features/landing/fonts";
import { HeroExperience } from "@/features/landing/HeroExperience";
import { PhoneTour } from "@/features/landing/PhoneTour";
import { ThemePicker } from "@/features/landing/ThemePicker";
import { Drift, ParallaxImage } from "@/features/landing/Parallax";
import { Reveal } from "@/features/landing/Reveal";
import "@/features/landing/landing.css";

export const metadata: Metadata = {
  title: "AvCenter · Invitaciones digitales para bodas y XV años",
  description:
    "Crea gratis una invitación digital que se abre como un sobre. Compártela con un link y recibe las confirmaciones en tu lista de invitados.",
};

const CREATE_HREF = "/admin/login";
const DEMO_HREF = "/i/demo";

// Fotografía con licencia de Unsplash (créditos en el pie de página).
const PHOTOS = {
  celebration: {
    src: "https://images.unsplash.com/photo-1629219219925-ea8de62f2d68",
    alt: "Una pareja de recién casados sale de su boda entre invitados que levantan luces",
    credit: "Omar Lopez",
  },
  guest: {
    src: "https://images.unsplash.com/photo-1769374077120-80987711ae28",
    alt: "Manos de una invitada sosteniendo su celular durante una boda",
    credit: "Fotógrafo Samuel Cruz",
  },
  table: {
    src: "https://images.unsplash.com/photo-1767050241759-a35754ea2471",
    alt: "Mesa de boda con flores, copas y un letrero con el número de mesa",
    credit: "Katie Puzatova",
  },
  longTable: {
    src: "https://images.unsplash.com/photo-1750735677308-34756dc5e821",
    alt: "Mesa larga de banquete decorada con velas y flores",
    credit: "Hồng Xuân Văn",
  },
};

// Las 22 secciones del editor, agrupadas por para qué sirven.
const BLOCK_GROUPS = [
  { title: "Para contar su historia", items: ["Portada", "Frase", "Texto", "Foto", "Galería", "Video", "Cuenta regresiva"] },
  { title: "Para organizar el día", items: ["Celebraciones", "Itinerario", "Ubicación", "Hoteles", "Padres", "Código de vestimenta", "Niños"] },
  { title: "Para que sus invitados participen", items: ["Confirmación", "Libro de mensajes", "Fotos de invitados", "Mesa de regalos", "Regalos en sobre"] },
  { title: "Para acomodar todo a su gusto", items: ["Separador", "Cuadrícula", "Fila"] },
];

const FAQ = [
  { q: "¿Cuánto cuesta?", a: "Crear tu invitación es gratis." },
  {
    q: "¿Necesito saber diseño o programación?",
    a: "No. Eliges las secciones, escribes tus datos y acomodas todo arrastrando. La vista previa te muestra cómo la verán tus invitados.",
  },
  { q: "¿Sirve para XV años u otros eventos?", a: "Sí. Puedes crear invitaciones para bodas, XV años y cualquier otra celebración." },
  {
    q: "¿Cómo la comparto?",
    a: "Con un link que puedes mandar por WhatsApp, redes sociales o correo. También puedes descargar un código QR para imprimirlo.",
  },
  { q: "¿Puedo hacer cambios después de enviarla?", a: "Sí. El link sigue siendo el mismo y tus invitados ven siempre la versión más reciente." },
  { q: "¿Mis invitados tienen que descargar algo?", a: "No. La invitación se abre en el navegador de su celular o computadora." },
];

const PAD = "px-[clamp(1.25rem,3.8vw,4rem)]";
const WRAP = `mx-auto max-w-[84rem] ${PAD}`;
const H2 = "text-[clamp(2rem,4.2vw,3.5rem)] font-[520] leading-[1.05] text-balance";

export default function Home() {
  return (
    <div className={`lp ${instrumentSans.variable} ${cormorant.variable} min-h-screen bg-[var(--paper)] text-[var(--ink)]`}>
      <a
        href="#contenido"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[70] focus:bg-[var(--ink)] focus:px-4 focus:py-2 focus:text-[var(--paper)]"
      >
        Saltar al contenido
      </a>

      {/* ── Menú ─────────────────────────────────────────────── */}
      <header className={`${WRAP} relative z-20 flex items-center justify-between gap-6 py-5`}>
        <Link href="/" rel="home" className="text-lg font-[600]">
          AvCenter
        </Link>
        <nav aria-label="Principal" className="flex items-center gap-x-7 text-base">
          <a href="#recorrido" className="hidden hover:underline md:inline">
            Cómo funciona
          </a>
          <a href="#organizadores" className="hidden hover:underline md:inline">
            Para organizadores
          </a>
          <a href="#preguntas" className="hidden hover:underline md:inline">
            Preguntas
          </a>
          <Link href={CREATE_HREF} className="lp-link font-[560]">
            Entrar
          </Link>
        </nav>
      </header>

      <main id="contenido">
        {/* ── 1. Apertura: sobre 3D personalizable ───────────────── */}
        <HeroExperience />

        {/* ── 2. Foto a todo lo ancho ───────────────────────────── */}
        <ParallaxImage
          src={PHOTOS.celebration.src}
          alt={PHOTOS.celebration.alt}
          depth={14}
          className="h-[92svh] min-h-[32rem] bg-[#2b2320]"
        >
          <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/15 to-transparent" />
          <div className={`${WRAP} absolute inset-x-0 bottom-0 pb-[clamp(2.5rem,7vw,6rem)] text-[#f6f1ea]`}>
            <Reveal>
              <h2 className="max-w-[16ch] text-[clamp(2.4rem,6vw,5.6rem)] font-[520] leading-[1.0] text-balance">
                Para el día que van a recordar siempre
              </h2>
              <p className="mt-5 max-w-[42ch] text-[clamp(1.1rem,1.4vw,1.3rem)] leading-relaxed text-white/80">
                Y para todo lo que pasa antes: avisar la fecha, explicar dónde es cada celebración y saber quién viene.
              </p>
            </Reveal>
          </div>
        </ParallaxImage>

        {/* ── 3. Recorrido con el teléfono fijo ─────────────────── */}
        <div id="recorrido">
          <div className={`${WRAP} pt-[clamp(4rem,9vw,8rem)]`}>
            <Reveal>
              <h2 className={`${H2} max-w-[20ch]`}>Una invitación con todo lo que sus invitados necesitan saber</h2>
            </Reveal>
          </div>
          <PhoneTour />
        </div>

        {/* ── 4. Lo que reciben los invitados ───────────────────── */}
        <section className="bg-[var(--sheet)]">
          <div className={`${WRAP} grid items-center gap-14 py-[clamp(4rem,9vw,9rem)] md:grid-cols-[1fr_1.1fr] md:gap-20`}>
            <Reveal>
              <h2 className={H2}>Un mensaje, y cada invitado la tiene en su celular</h2>
              <p className="mt-5 max-w-[40ch] text-lg leading-relaxed text-[var(--ink-soft)]">
                Mandas el link por WhatsApp, redes o correo. No tienen que descargar nada: se abre en el navegador, con un
                botón para guardar la fecha en su calendario.
              </p>
            </Reveal>

            <div className="relative">
              <ParallaxImage
                src={PHOTOS.guest.src}
                alt={PHOTOS.guest.alt}
                depth={8}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="aspect-[4/5] w-[86%] bg-[#d9cbb5]"
              />
              <Drift distance={50} className="absolute -bottom-6 right-0 w-[min(78%,20rem)]">
                <figure className="rounded-2xl bg-[#d9f2c9] p-2 text-[0.95rem] text-[#1f2a1c] shadow-[0_24px_50px_-20px_rgba(0,0,0,0.45)]">
                  <div className="overflow-hidden rounded-xl bg-white/75">
                    <div className="flex aspect-[16/8] items-center justify-center bg-[#f3ece2]">
                      <p className="lp-serif text-2xl text-[#2b2320]">Sofía &amp; Alejandro</p>
                    </div>
                    <div className="px-3 py-2">
                      <p className="font-[600] leading-snug">Sofía &amp; Alejandro · Nos casamos</p>
                      <p className="truncate text-sm opacity-70">wedding-nine-ebon.vercel.app/i/sofia-y-alejandro</p>
                    </div>
                  </div>
                  <p className="px-1.5 pb-1 pt-2">¡Nos casamos! Aquí está nuestra invitación 🤍</p>
                  <figcaption className="sr-only">Ejemplo del link compartido por WhatsApp</figcaption>
                </figure>
              </Drift>
            </div>
          </div>
        </section>

        {/* ── 5. Estilos: el tema tiñe toda la página ───────────── */}
        <section className={`${WRAP} py-[clamp(4rem,9vw,9rem)]`}>
          <ThemePicker />
        </section>

        {/* ── 6. Confirmaciones y mesas ─────────────────────────── */}
        <section className="bg-[var(--sheet)]">
          <div className={`${WRAP} grid items-center gap-14 py-[clamp(4rem,9vw,9rem)] md:grid-cols-[1.1fr_1fr] md:gap-20`}>
            <div className="relative order-2 md:order-1">
              <ParallaxImage
                src={PHOTOS.table.src}
                alt={PHOTOS.table.alt}
                depth={8}
                sizes="(min-width: 768px) 50vw, 100vw"
                className="ml-auto aspect-[4/5] w-[86%] bg-[#d9cbb5]"
              />
              <Drift distance={60} className="absolute -bottom-8 left-0 w-[min(76%,19rem)]">
                <figure className="rounded-[24px] bg-[#fbf8f3] px-6 py-7 text-center text-[#2b2320] shadow-[0_30px_60px_-25px_rgba(0,0,0,0.45)]">
                  <p className="lp-serif text-3xl">¡Confirmado!</p>
                  <p className="mt-2 text-[#6b5d55]">Gracias, Mariana. Te esperamos.</p>
                  <p className="mt-4 inline-block rounded-full border border-[#2b2320]/40 px-4 py-1.5">
                    Tu mesa: <strong className="font-[600]">Mesa 4</strong>
                  </p>
                  <figcaption className="mt-4 text-xs text-[#6b5d55]">Ejemplo de lo que ve un invitado al confirmar</figcaption>
                </figure>
              </Drift>
            </div>
            <Reveal className="order-1 md:order-2">
              <h2 className={H2}>Cada invitado confirma desde su propio link</h2>
              <p className="mt-5 max-w-[40ch] text-lg leading-relaxed text-[var(--ink-soft)]">
                Puedes mandar un link personalizado a cada invitado. Ve su nombre y cuántos acompañantes puede llevar,
                confirma ahí mismo y, si ya acomodaste las mesas, ve cuál le toca. La respuesta llega a tu lista.
              </p>
            </Reveal>
          </div>
        </section>

        {/* ── 7. Todas las secciones ────────────────────────────── */}
        <section className={`${WRAP} grid gap-12 py-[clamp(4rem,9vw,9rem)] md:grid-cols-[0.9fr_1.4fr] md:gap-20`}>
          <div className="md:sticky md:top-[10vh] md:self-start">
            <Reveal>
              <h2 className={H2}>Arma la invitación con las secciones que quieran</h2>
              <p className="mt-5 max-w-[36ch] text-lg leading-relaxed text-[var(--ink-soft)]">
                Hay 22 tipos de sección. Agrega solo las que necesites, ordénalas arrastrando y elige cómo aparece cada una
                al deslizar.
              </p>
            </Reveal>
            <ParallaxImage
              src={PHOTOS.longTable.src}
              alt={PHOTOS.longTable.alt}
              depth={10}
              sizes="(min-width: 768px) 35vw, 100vw"
              className="mt-10 hidden aspect-[4/3] bg-[#d9cbb5] md:block"
            />
          </div>
          <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2">
            {BLOCK_GROUPS.map((group, idx) => (
              <Reveal key={group.title} delay={idx * 0.05}>
                <h3 className="border-t border-[var(--ink)]/15 pt-4 font-[600]">{group.title}</h3>
                <ul className="lp-serif mt-4 space-y-1 text-[1.6rem] leading-snug">
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </section>

        {/* ── 8. Para organizadores ─────────────────────────────── */}
        <section id="organizadores" className="bg-[var(--night)] text-[#f6f1ea]">
          <div className={`${WRAP} grid gap-14 py-[clamp(4rem,9vw,9rem)] md:grid-cols-[1.1fr_1fr] md:gap-20`}>
            <Reveal>
              <h2 className="text-[clamp(2.2rem,5vw,4.4rem)] font-[520] leading-[1.02] text-balance">
                ¿Organizas bodas? Todas tus invitaciones en un solo lugar
              </h2>
              <Link href={CREATE_HREF} className="lp-button lp-button--light mt-10">
                Crear una invitación
              </Link>
            </Reveal>
            <dl className="space-y-7 text-lg">
              {[
                ["Un evento por cliente", "Cada boda o XV años con su propia invitación y su propio link."],
                ["Lista de invitados y mesas", "Links personalizados, confirmaciones y distribución de mesas."],
                ["Mensajes y fotos bajo control", "Lo que publican los invitados se muestra solo cuando lo apruebas."],
                ["Código QR listo para imprimir", "Descárgalo para invitaciones impresas, mesas o recuerdos."],
              ].map(([t, d], idx) => (
                <Reveal key={t} delay={idx * 0.05}>
                  <div className="border-t border-white/15 pt-5">
                    <dt className="font-[600]">{t}</dt>
                    <dd className="mt-1 text-white/70">{d}</dd>
                  </div>
                </Reveal>
              ))}
            </dl>
          </div>
        </section>

        {/* ── 9. Preguntas frecuentes ───────────────────────────── */}
        <section id="preguntas" className={`${WRAP} grid gap-10 py-[clamp(4rem,9vw,9rem)] md:grid-cols-[1fr_1.4fr] md:gap-20`}>
          <h2 className={H2}>Preguntas frecuentes</h2>
          <div className="border-t border-[var(--ink)]/15">
            {FAQ.map((item) => (
              <details key={item.q} className="group border-b border-[var(--ink)]/15">
                <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-6 py-4 text-lg font-[560] [&::-webkit-details-marker]:hidden">
                  {item.q}
                  <span aria-hidden className="text-2xl font-normal leading-none transition-transform duration-200 group-open:rotate-45">
                    +
                  </span>
                </summary>
                <p className="max-w-[60ch] pb-6 text-lg leading-relaxed text-[var(--ink-soft)]">{item.a}</p>
              </details>
            ))}
          </div>
        </section>

        {/* ── 10. Cierre ────────────────────────────────────────── */}
        <section className="bg-[var(--sheet)]">
          <div className={`${WRAP} flex flex-col items-start gap-8 py-[clamp(4.5rem,10vw,10rem)] md:flex-row md:items-end md:justify-between`}>
            <h2 className="max-w-[14ch] text-[clamp(2.4rem,5.6vw,5.4rem)] font-[520] leading-[1.02] text-balance">
              Empieza por el sobre
            </h2>
            <div className="flex flex-col items-start gap-4 md:items-end">
              <Link href={CREATE_HREF} className="lp-button">
                Crear mi invitación
              </Link>
              <Link href={DEMO_HREF} className="lp-link">
                Abrir el ejemplo completo
              </Link>
            </div>
          </div>
        </section>
      </main>

      <footer className={`${WRAP} flex flex-wrap items-start justify-between gap-6 py-8 text-sm text-[var(--ink-soft)]`}>
        <div className="space-y-1">
          <p>© 2026 AvCenter Invitations</p>
          <p>
            Fotografía en{" "}
            <a href="https://unsplash.com" className="lp-link" rel="noreferrer" target="_blank">
              Unsplash
            </a>
            : {Object.values(PHOTOS).map((p) => p.credit).join(", ")}.
          </p>
        </div>
        <Link href={CREATE_HREF} className="lp-link">
          Entrar
        </Link>
      </footer>
    </div>
  );
}
