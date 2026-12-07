import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import { useI18n } from "@/lib/i18n";
import { WALLETS } from "@/lib/wallet-catalog";

function WalletMark({ wallet }) {
  const [broken, setBroken] = useState(false);

  if (wallet.slug && !broken) {
    return (
      <span className="grid size-12 place-items-center rounded-full bg-white shadow-sm ring-1 ring-black/5">
        <img
          src={`https://cdn.simpleicons.org/${wallet.slug}`}
          alt=""
          width={26}
          height={26}
          loading="lazy"
          decoding="async"
          onError={() => setBroken(true)}
        />
      </span>
    );
  }

  return (
    <span
      className="grid size-12 place-items-center rounded-full text-[17px] font-bold text-white"
      style={{ backgroundColor: wallet.color }}
      aria-hidden="true"
    >
      {wallet.monogram}
    </span>
  );
}

export function WalletPicker({ value, onPick, disabled }) {
  const { t } = useI18n();
  const [query, setQuery] = useState("");
  const results = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return needle ? WALLETS.filter((wallet) => wallet.label.toLowerCase().includes(needle)) : WALLETS;
  }, [query]);

  return (
    <div className="space-y-3">
      <div className="relative">
        <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-navy/35" />
        <input
          type="search"
          value={query}
          disabled={disabled}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={t("submissions.searchWallets")}
          className="h-10 w-full rounded-[3px] border border-input bg-white pl-9 pr-3 text-[12.5px] text-navy placeholder:text-navy/35 focus:border-slate-900/45 focus:outline-none focus:ring-2 focus:ring-slate-900/5"
        />
      </div>

      {results.length === 0 && <p className="text-[11.5px] text-navy/55">{t("submissions.noWalletMatch")}</p>}

      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-4">
        {results.map((wallet) => {
          const active = value === wallet.code;
          return (
            <button
              key={wallet.code}
              type="button"
              disabled={disabled}
              aria-pressed={active}
              onClick={() => onPick(wallet.code)}
              className={`flex flex-col items-center gap-2 rounded-[4px] border px-2 py-3 text-center transition ${
                active
                  ? "border-dash-red bg-dash-red/[0.04] ring-1 ring-dash-red"
                  : "border-dash-line bg-white hover:border-navy/30"
              }`}
            >
              <WalletMark wallet={wallet} />
              <span className="text-[11px] font-medium leading-tight text-navy">{wallet.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
