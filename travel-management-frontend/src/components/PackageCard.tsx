
import Link from "next/link";

type PackageCardProps = {
  id: number;
  name: string;
  location: string;
  days: number;
  price: number;
  image: string;
  label: string;
};

export default function PackageCard({
  id,
  name,
  location,
  days,
  price,
  image,
  label,
}: PackageCardProps) {
  return (
    <article className="group overflow-hidden rounded-[1.5rem] bg-white shadow-sm transition duration-500 hover:-translate-y-2 hover:shadow-2xl hover:shadow-slate-900/10">

      {/* Large destination photograph */}
      <Link
        href={`/packages/${id}`}
        className="relative block h-[280px] overflow-hidden sm:h-[310px]"
      >
        <div
          className="absolute inset-0 bg-cover bg-center transition duration-700 group-hover:scale-110"
          style={{ backgroundImage: `url('${image}')` }}
        />

        <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/10" />

        <span className="absolute left-5 top-5 rounded-full border border-white/40 bg-black/20 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-white backdrop-blur-md">
          {label}
        </span>

        <div className="absolute bottom-5 left-5 right-5 flex items-end justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-[0.2em] text-white/80">
              {location}
            </p>
            <p className="mt-2 font-display text-2xl font-bold text-white">
              {name}
            </p>
          </div>

          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-xl text-brand transition duration-300 group-hover:rotate-45">
            ↗
          </span>
        </div>
      </Link>

      {/* Package details */}
      <div className="p-6 sm:p-7">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm text-muted">
            {days} days / {Math.max(days - 1, 0)} nights
          </p>

          <p className="text-xs font-semibold uppercase tracking-wider text-brand">
            Available journey
          </p>
        </div>

        <div className="mt-6 flex items-end justify-between gap-4 border-t border-line pt-5">
          <div>
            <p className="text-xs text-muted">Starting from</p>
            <p className="mt-1 font-display text-2xl font-bold text-ink">
              ₹{price.toLocaleString("en-IN")}
            </p>
          </div>

          <Link
            href={`/packages/${id}`}
            className="rounded-full bg-brand px-5 py-3 text-sm font-semibold text-white transition hover:bg-brand-dark"
          >
            Discover trip
          </Link>
        </div>
      </div>
    </article>
  );
}
