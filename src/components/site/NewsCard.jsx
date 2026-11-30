import { Link } from "@tanstack/react-router";
import { Image } from "@/components/ui/image";

export function NewsCard({ item }) {
  return (
    <Link
      to="/news/$slug"
      params={{ slug: item.slug }}
      className="group flex flex-col overflow-hidden rounded-[4px] border border-border/60 bg-white shadow-[0_1px_2px_rgba(16,24,32,0.04)] transition-shadow hover:shadow-[0_20px_45px_-28px_rgba(16,24,32,0.4)]"
    >
      <div className="relative aspect-[16/9] overflow-hidden bg-navy/10">
        <Image
          src={item.image}
          alt=""
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]"
        />
        <span className="absolute bottom-3 left-3 rounded-[2px] bg-navy/90 px-2 py-[3px] text-[8px] font-medium uppercase tracking-[0.16em] text-white">
          {item.tag}
        </span>
      </div>
      <div className="flex flex-1 flex-col border-t border-border p-5">
        <p className="text-[9px] font-medium uppercase tracking-[0.16em] text-navy/40">
          {item.category} · {item.date}
        </p>
        <h3 className="mt-2.5 text-[14.5px] font-semibold leading-snug text-navy transition-colors group-hover:text-red-500">
          {item.title}
        </h3>
        <p className="mt-2.5 flex-1 text-[12px] leading-[1.65] text-navy/55">{item.excerpt}</p>
      </div>
    </Link>
  );
}