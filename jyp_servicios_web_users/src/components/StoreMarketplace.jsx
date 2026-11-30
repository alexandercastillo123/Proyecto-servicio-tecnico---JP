import React from "react";
import PageShell from "./common/PageShell";
import { ArrowUpRight, ShieldCheck, Store, Truck, Wrench } from "lucide-react";
import { useNavigate } from "react-router-dom";

/**
 * Pantalla institucional que invita a la tienda oficial externa de JyP.
 * Usa el stack normal de la app (Tailwind + lucide-react + PageShell), sin MUI,
 * y los tokens de src/styles/tokens.css para evitar glows/neones.
 *
 * VITE_OFFICIAL_STORE_URL en .env define el destino del botón principal.
 */
const OFFICIAL_STORE_URL = (import.meta.env.VITE_OFFICIAL_STORE_URL || "").trim();

const benefits = [
  {
    icon: ShieldCheck,
    title: "Repuestos originales",
    text: "Componentes certificados con garantía oficial JyP.",
  },
  {
    icon: Truck,
    title: "Despacho a todo el Perú",
    text: "Envíos seguros a Lima y provincias.",
  },
  {
    icon: Wrench,
    title: "Maquinaria y herramientas",
    text: "Equipos de diagnóstico y herramientas de precisión.",
  },
];

const primaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md bg-[var(--primary)] px-5 py-2.5 text-xs font-bold text-white transition-colors hover:bg-[var(--primary-dim)] disabled:cursor-not-allowed disabled:opacity-50";
const secondaryButton =
  "inline-flex items-center justify-center gap-2 rounded-md border border-[var(--border)] px-5 py-2.5 text-xs font-bold text-[var(--text-body)] transition-colors hover:bg-[var(--bg-hover)]";

const StoreMarketplace = () => {
  const navigate = useNavigate();

  return (
    <PageShell className="pb-10">
      <div className="mx-auto w-full max-w-5xl space-y-10">
        {/* Encabezado */}
        <header className="border-b border-[var(--border)] pb-8">
          <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.18em] text-[var(--text-secondary)]">
            <span className="h-3 w-0.5 bg-[var(--primary)]" />
            Tienda oficial JyP
          </p>

          <h1
            className="mt-4 text-3xl font-bold tracking-tight text-[var(--text-title)] sm:text-4xl"
            style={{ fontFamily: "'Plus Jakarta Sans', sans-serif" }}
          >
            Repuestos, maquinaria y herramientas
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-7 text-[var(--text-body)]">
            Encuentra el catálogo completo de componentes, equipos de diagnóstico y
            accesorios en la tienda oficial de JyP. Productos con garantía y atención
            especializada para cada proyecto.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3">
            {OFFICIAL_STORE_URL ? (
              <a
                href={OFFICIAL_STORE_URL}
                target="_blank"
                rel="noopener noreferrer"
                className={primaryButton}
              >
                Visitar tienda oficial de JyP
                <ArrowUpRight size={15} />
              </a>
            ) : (
              <button type="button" disabled className={primaryButton}>
                Visitar tienda oficial de JyP
                <ArrowUpRight size={15} />
              </button>
            )}

            <button
              type="button"
              onClick={() => navigate("/stores")}
              className={secondaryButton}
            >
              Ver tiendas y talleres
            </button>
          </div>

          {!OFFICIAL_STORE_URL && (
            <p className="mt-4 text-[11px] text-[var(--text-dim)]">
              El botón se activará al configurar VITE_OFFICIAL_STORE_URL en el archivo .env
            </p>
          )}
        </header>

        {/* Beneficios: un solo panel con separadores finos */}
        <section>
          <h2 className="text-xs font-bold uppercase tracking-[0.14em] text-[var(--text-secondary)]">
            Por qué comprar en la tienda oficial
          </h2>

          <div className="mt-4 grid gap-px overflow-hidden rounded-lg border border-[var(--border)] bg-[var(--border)] sm:grid-cols-3">
            {benefits.map(({ icon: Icon, title, text }) => (
              <div key={title} className="bg-[var(--bg-surface)] p-6">
                <div className="flex h-10 w-10 items-center justify-center rounded-md border border-[var(--border-primary)] text-[var(--primary)]">
                  <Icon size={20} />
                </div>
                <h3 className="mt-4 text-sm font-bold text-[var(--text-title)]">
                  {title}
                </h3>
                <p className="mt-2 text-xs leading-6 text-[var(--text-body)]">
                  {text}
                </p>
              </div>
            ))}
          </div>
        </section>

        {/* Atención presencial */}
        <section className="flex flex-col gap-5 rounded-lg border border-[var(--border)] bg-[var(--bg-surface)] p-6 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-bold text-[var(--text-title)]">
              ¿Necesitas asesoramiento antes de comprar?
            </h2>
            <p className="mt-1 text-xs text-[var(--text-body)]">
              Visita nuestros talleres y laboratorios oficiales.
            </p>
          </div>

          <button
            type="button"
            onClick={() => navigate("/stores")}
            className={`${secondaryButton} shrink-0`}
          >
            Ver sucursales
            <Store size={15} />
          </button>
        </section>
      </div>
    </PageShell>
  );
};

export default StoreMarketplace;
