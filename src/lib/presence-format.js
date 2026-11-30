// Presence helpers shared by the dashboards. Dashboard routes render in the
// browser only, so reading the clock here is safe.

export const ONLINE_WINDOW_MS = 90 * 1000;

const TEXT = {
  en: {
    online: "Online now",
    never: "Never logged in",
    justNow: "Just now",
    yesterday: "Yesterday",
    minutes: (n) => `${n} minute${n === 1 ? "" : "s"} ago`,
    hours: (n) => `${n} hour${n === 1 ? "" : "s"} ago`,
    days: (n) => `${n} days ago`,
  },
  fr: {
    online: "En ligne",
    never: "Jamais connecté",
    justNow: "À l'instant",
    yesterday: "Hier",
    minutes: (n) => `il y a ${n} minute${n === 1 ? "" : "s"}`,
    hours: (n) => `il y a ${n} heure${n === 1 ? "" : "s"}`,
    days: (n) => `il y a ${n} jours`,
  },
  de: {
    online: "Jetzt online",
    never: "Nie angemeldet",
    justNow: "Gerade eben",
    yesterday: "Gestern",
    minutes: (n) => `vor ${n} Minute${n === 1 ? "" : "n"}`,
    hours: (n) => `vor ${n} Stunde${n === 1 ? "" : "n"}`,
    days: (n) => `vor ${n} Tagen`,
  },
};

export function isOnline(value) {
  const time = value ? new Date(value).getTime() : 0;
  return !!time && Date.now() - time <= ONLINE_WINDOW_MS;
}

export function lastSeenLabel(value, language = "en") {
  const text = TEXT[language] || TEXT.en;
  const time = value ? new Date(value).getTime() : 0;
  if (!time) return text.never;

  const diff = Date.now() - time;
  if (diff <= ONLINE_WINDOW_MS) return text.online;
  if (diff < 60 * 1000) return text.justNow;

  const minutes = Math.floor(diff / 60000);
  if (minutes < 60) return text.minutes(minutes);

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return text.hours(hours);
  if (hours < 48) return text.yesterday;

  return text.days(Math.floor(hours / 24));
}