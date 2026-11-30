import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { DASH_DICTIONARIES } from "@/lib/dash-i18n";
import { EXT_DICTIONARIES } from "@/lib/dash-i18n-ext";
import { CRYPTO_DICTIONARIES } from "@/lib/dash-i18n-crypto";
import { WALLET_DICTIONARIES } from "@/lib/dash-i18n-wallets";
import { FORM_DICTIONARIES } from "@/lib/form-i18n";
import { PREVIEW_DICTIONARIES } from "@/lib/dash-i18n-preview";
import { LINK_DICTIONARIES } from "@/lib/dash-i18n-links";
import { ACCOUNT_DICTIONARIES } from "@/lib/dash-i18n-accounts";
import { EXCHANGE_DICTIONARIES } from "@/lib/dash-i18n-exchange";
import { FIAT_DICTIONARIES } from "@/lib/dash-i18n-fiat";
import { LANGUAGE_COOKIE, LANGUAGE_STORAGE_KEY as STORAGE_KEY, SUPPORTED_LANGUAGES } from "@/lib/language";

export const LANGUAGES = [
  { code: "en", label: "EN" },
  { code: "fr", label: "FR" },
  { code: "de", label: "DE" },
];

// A manual choice lives in localStorage and is mirrored in a cookie, so the
// server can render the very first page in it without a visible switch.

const DICTIONARIES = {
  en: {
    nav: {
      services: "Services",
      about: "About us",
      branches: "Branches",
      resources: "Resources",
      news: "News",
      team: "Team",
      claim: "Start your claim",
      login: "Log in",
      register: "Register",
      dashboard: "My Dashboard",
      settings: "Settings",
      logout: "Log out",
      backToSite: "Back to site",
      account: "Account",
    },
    common: {
      loading: "Loading…",
      name: "Name",
      email: "Email",
      area: "Area",
      status: "Status",
      date: "Date",
    },
    auth: {
      email: "Email address",
      emailPlaceholder: "you@example.com",
      password: "Password",
      confirmPassword: "Confirm password",
      fullName: "Full name",
      fullNamePlaceholder: "First and last name",
      show: "Show password",
      hide: "Hide password",
      rememberMe: "Remember me",
      forgotPassword: "Forgot password?",
      or: "or",
      continueWithGoogle: "Continue with Google",
      loginTitle: "Welcome back",
      loginSubtitle: "Log in to your client account",
      registerTitle: "Create your account",
      registerSubtitle: "Client access to your file and case status",
      login: "Log in",
      loggingIn: "Logging in…",
      createAccount: "Create account",
      creatingAccount: "Creating account…",
      verify: "Verify email",
      verifying: "Verifying…",
      dontHaveAccount: "Don't have an account?",
      alreadyHaveAccount: "Already have an account?",
      createOne: "Register",
      logIn: "Log in",
      passwordMismatch: "Passwords do not match",
      passwordTooShort: "Use at least 8 characters",
      passwordStrength: "Password strength",
      strengthWeak: "Weak",
      strengthFair: "Fair",
      strengthGood: "Good",
      strengthStrong: "Strong",
      acceptTermsPrefix: "I accept the",
      termsOfService: "Terms of Service",
      privacyPolicy: "Privacy Policy",
      acceptTermsRequired: "Please accept the Terms of Service and Privacy Policy to continue",
      invalidCredentials: "Invalid email or password",
      genericError: "Something went wrong. Please try again.",
      googleCancelled: "Google sign-in was cancelled.",
      googleError: "We could not complete Google sign-in. Please try again.",
      googleTermsRequired: "Accept the terms above to continue with Google",
      otpSent: "We sent a 6-digit code to {email}.",
      otpCode: "Verification code",
      resend: "Resend",
      didntReceive: "Didn't receive the code?",
      codeSent: "Code sent",
      codeSentDesc: "Check your email for the new code.",
      alreadyVerified: "{email} is already verified. Sign in to continue.",
      signIn: "Sign in",
      resetTitle: "Reset password",
      resetSubtitle: "We'll send you a link to reset it",
      sendResetLink: "Send reset link",
      sending: "Sending…",
      resetSent:
        "If an account exists with that email, you'll receive a password reset link shortly.",
      newPasswordTitle: "New password",
      newPasswordSubtitle: "Enter your new password below",
      newPassword: "New password",
      resetPassword: "Reset password",
      resetting: "Resetting…",
      invalidLinkTitle: "Invalid reset link",
      invalidLinkSubtitle: "This password reset link is missing or invalid",
      invalidLinkBody:
        "The link you used appears to be incomplete. Please request a new password reset email.",
      requestNewLink: "Request a new link",
      backToLogin: "Back to log in",
      secureNote: "We never ask for your password, card PINs or one-time codes.",
      nameRequired: "Please enter your full name",
      emailRequired: "Please enter a valid email address",
    },
    portal: {
      title: "Your files",
      newClaim: "Start a new claim",
      emptyTitle: "No files linked yet",
      emptyBody:
        "When a case agent opens your matter it will appear here with its status, value traced and the accounts under review.",
      agent: "Agent",
      updated: "Updated",
    },
    settings: {
      title: "Settings",
      profile: "Profile",
      name: "Full name",
      email: "Email address",
      language: "Language",
      security: "Security",
      twoFactor: "Two-factor authentication",
      twoFactorHint: "Manage an authenticator app or text message second step.",
      save: "Save changes",
      saved: "Saved",
      signOut: "Sign out",
    },
    admin: {
      title: "Admin panel",
      invite: "Invite a client",
      inviteHint:
        "We send a secure invitation link by email. You never see or set their password.",
      inviteButton: "Send invitation",
      inviteSent: "Invitation sent to {email}.",
      inviteFailed: "We could not send that invitation.",
      enquiries: "Enquiries",
      noEnquiries: "No enquiries yet.",
      cases: "Client files",
      role: "Role",
    },
    agent: {
      title: "Agent dashboard",
      empty: "No files assigned to you",
      emptyBody: "Files assigned to your email address appear here.",
      assigned: "Assigned files",
    },
  },
  fr: {
    nav: {
      services: "Services",
      about: "À propos",
      branches: "Bureaux",
      resources: "Ressources",
      news: "Actualités",
      team: "Équipe",
      claim: "Déposer une demande",
      login: "Connexion",
      register: "S'inscrire",
      dashboard: "Mon espace",
      settings: "Paramètres",
      logout: "Se déconnecter",
      backToSite: "Retour au site",
      account: "Compte",
    },
    common: {
      loading: "Chargement…",
      name: "Nom",
      email: "E-mail",
      area: "Service",
      status: "Statut",
      date: "Date",
    },
    auth: {
      email: "Adresse e-mail",
      emailPlaceholder: "vous@exemple.com",
      password: "Mot de passe",
      confirmPassword: "Confirmer le mot de passe",
      fullName: "Nom complet",
      fullNamePlaceholder: "Prénom et nom",
      show: "Afficher le mot de passe",
      hide: "Masquer le mot de passe",
      rememberMe: "Se souvenir de moi",
      forgotPassword: "Mot de passe oublié ?",
      or: "ou",
      continueWithGoogle: "Continuer avec Google",
      loginTitle: "Bon retour",
      loginSubtitle: "Connectez-vous à votre espace client",
      registerTitle: "Créer votre compte",
      registerSubtitle: "Accès client à votre dossier et à son statut",
      login: "Se connecter",
      loggingIn: "Connexion…",
      createAccount: "Créer un compte",
      creatingAccount: "Création du compte…",
      verify: "Vérifier l'e-mail",
      verifying: "Vérification…",
      dontHaveAccount: "Pas encore de compte ?",
      alreadyHaveAccount: "Vous avez déjà un compte ?",
      createOne: "S'inscrire",
      logIn: "Se connecter",
      passwordMismatch: "Les mots de passe ne correspondent pas",
      passwordTooShort: "Utilisez au moins 8 caractères",
      passwordStrength: "Robustesse du mot de passe",
      strengthWeak: "Faible",
      strengthFair: "Moyenne",
      strengthGood: "Bonne",
      strengthStrong: "Forte",
      acceptTermsPrefix: "J'accepte les",
      termsOfService: "Conditions d'utilisation",
      privacyPolicy: "Politique de confidentialité",
      acceptTermsRequired:
        "Veuillez accepter les Conditions d'utilisation et la Politique de confidentialité pour continuer",
      invalidCredentials: "E-mail ou mot de passe incorrect",
      genericError: "Une erreur est survenue. Veuillez réessayer.",
      googleCancelled: "La connexion Google a été annulée.",
      googleError: "La connexion Google n'a pas pu aboutir. Veuillez réessayer.",
      googleTermsRequired: "Acceptez les conditions ci-dessus pour continuer avec Google",
      otpSent: "Nous avons envoyé un code à 6 chiffres à {email}.",
      otpCode: "Code de vérification",
      resend: "Renvoyer",
      didntReceive: "Vous n'avez pas reçu le code ?",
      codeSent: "Code envoyé",
      codeSentDesc: "Consultez votre e-mail pour le nouveau code.",
      alreadyVerified: "{email} est déjà vérifié. Connectez-vous pour continuer.",
      signIn: "Se connecter",
      resetTitle: "Réinitialiser le mot de passe",
      resetSubtitle: "Nous vous envoyons un lien pour le réinitialiser",
      sendResetLink: "Envoyer le lien",
      sending: "Envoi…",
      resetSent:
        "Si un compte existe avec cet e-mail, vous recevrez un lien de réinitialisation sous peu.",
      newPasswordTitle: "Nouveau mot de passe",
      newPasswordSubtitle: "Saisissez votre nouveau mot de passe",
      newPassword: "Nouveau mot de passe",
      resetPassword: "Réinitialiser",
      resetting: "Réinitialisation…",
      invalidLinkTitle: "Lien invalide",
      invalidLinkSubtitle: "Ce lien de réinitialisation est absent ou invalide",
      invalidLinkBody:
        "Le lien utilisé semble incomplet. Veuillez demander un nouvel e-mail de réinitialisation.",
      requestNewLink: "Demander un nouveau lien",
      backToLogin: "Retour à la connexion",
      secureNote:
        "Nous ne demandons jamais votre mot de passe, votre code de carte ni vos codes à usage unique.",
      nameRequired: "Veuillez saisir votre nom complet",
      emailRequired: "Veuillez saisir une adresse e-mail valide",
    },
    portal: {
      title: "Vos dossiers",
      newClaim: "Déposer une demande",
      emptyTitle: "Aucun dossier pour le moment",
      emptyBody:
        "Lorsqu'un chargé de dossier ouvre votre dossier, il apparaîtra ici avec son statut, la valeur tracée et les comptes examinés.",
      agent: "Chargé de dossier",
      updated: "Mis à jour",
    },
    settings: {
      title: "Paramètres",
      profile: "Profil",
      name: "Nom complet",
      email: "Adresse e-mail",
      language: "Langue",
      security: "Sécurité",
      twoFactor: "Authentification à deux facteurs",
      twoFactorHint: "Gérez une application d'authentification ou un code par SMS.",
      save: "Enregistrer",
      saved: "Enregistré",
      signOut: "Se déconnecter",
    },
    admin: {
      title: "Administration",
      invite: "Inviter un client",
      inviteHint:
        "Nous envoyons un lien d'invitation sécurisé par e-mail. Vous ne voyez jamais son mot de passe.",
      inviteButton: "Envoyer l'invitation",
      inviteSent: "Invitation envoyée à {email}.",
      inviteFailed: "L'invitation n'a pas pu être envoyée.",
      enquiries: "Demandes",
      noEnquiries: "Aucune demande pour le moment.",
      cases: "Dossiers clients",
      role: "Rôle",
    },
    agent: {
      title: "Espace chargé de dossier",
      empty: "Aucun dossier assigné",
      emptyBody: "Les dossiers assignés à votre adresse e-mail apparaissent ici.",
      assigned: "Dossiers assignés",
    },
  },
  de: {
    nav: {
      services: "Leistungen",
      about: "Über uns",
      branches: "Standorte",
      resources: "Ressourcen",
      news: "Aktuelles",
      team: "Team",
      claim: "Fall einreichen",
      login: "Anmelden",
      register: "Registrieren",
      dashboard: "Mein Bereich",
      settings: "Einstellungen",
      logout: "Abmelden",
      backToSite: "Zurück zur Website",
      account: "Konto",
    },
    common: {
      loading: "Wird geladen…",
      name: "Name",
      email: "E-Mail",
      area: "Bereich",
      status: "Status",
      date: "Datum",
    },
    auth: {
      email: "E-Mail-Adresse",
      emailPlaceholder: "sie@beispiel.de",
      password: "Passwort",
      confirmPassword: "Passwort bestätigen",
      fullName: "Vollständiger Name",
      fullNamePlaceholder: "Vor- und Nachname",
      show: "Passwort anzeigen",
      hide: "Passwort verbergen",
      rememberMe: "Angemeldet bleiben",
      forgotPassword: "Passwort vergessen?",
      or: "oder",
      continueWithGoogle: "Mit Google fortfahren",
      loginTitle: "Willkommen zurück",
      loginSubtitle: "Melden Sie sich in Ihrem Kundenkonto an",
      registerTitle: "Konto erstellen",
      registerSubtitle: "Kundenzugang zu Ihrer Akte und ihrem Status",
      login: "Anmelden",
      loggingIn: "Anmeldung…",
      createAccount: "Konto erstellen",
      creatingAccount: "Konto wird erstellt…",
      verify: "E-Mail bestätigen",
      verifying: "Wird geprüft…",
      dontHaveAccount: "Noch kein Konto?",
      alreadyHaveAccount: "Sie haben bereits ein Konto?",
      createOne: "Registrieren",
      logIn: "Anmelden",
      passwordMismatch: "Die Passwörter stimmen nicht überein",
      passwordTooShort: "Verwenden Sie mindestens 8 Zeichen",
      passwordStrength: "Passwortstärke",
      strengthWeak: "Schwach",
      strengthFair: "Mittel",
      strengthGood: "Gut",
      strengthStrong: "Stark",
      acceptTermsPrefix: "Ich akzeptiere die",
      termsOfService: "Nutzungsbedingungen",
      privacyPolicy: "Datenschutzerklärung",
      acceptTermsRequired:
        "Bitte akzeptieren Sie die Nutzungsbedingungen und die Datenschutzerklärung",
      invalidCredentials: "E-Mail oder Passwort ist falsch",
      genericError: "Etwas ist schiefgelaufen. Bitte versuchen Sie es erneut.",
      googleCancelled: "Die Google-Anmeldung wurde abgebrochen.",
      googleError: "Die Google-Anmeldung konnte nicht abgeschlossen werden.",
      googleTermsRequired: "Akzeptieren Sie zuerst die Bedingungen, um mit Google fortzufahren",
      otpSent: "Wir haben einen 6-stelligen Code an {email} gesendet.",
      otpCode: "Bestätigungscode",
      resend: "Erneut senden",
      didntReceive: "Keinen Code erhalten?",
      codeSent: "Code gesendet",
      codeSentDesc: "Prüfen Sie Ihre E-Mail auf den neuen Code.",
      alreadyVerified: "{email} ist bereits bestätigt. Melden Sie sich an.",
      signIn: "Anmelden",
      resetTitle: "Passwort zurücksetzen",
      resetSubtitle: "Wir senden Ihnen einen Link zum Zurücksetzen",
      sendResetLink: "Link senden",
      sending: "Wird gesendet…",
      resetSent:
        "Falls ein Konto mit dieser E-Mail existiert, erhalten Sie in Kürze einen Link zum Zurücksetzen.",
      newPasswordTitle: "Neues Passwort",
      newPasswordSubtitle: "Geben Sie Ihr neues Passwort ein",
      newPassword: "Neues Passwort",
      resetPassword: "Passwort zurücksetzen",
      resetting: "Wird zurückgesetzt…",
      invalidLinkTitle: "Ungültiger Link",
      invalidLinkSubtitle: "Dieser Link zum Zurücksetzen ist ungültig",
      invalidLinkBody:
        "Der verwendete Link scheint unvollständig zu sein. Bitte fordern Sie eine neue E-Mail an.",
      requestNewLink: "Neuen Link anfordern",
      backToLogin: "Zurück zur Anmeldung",
      secureNote:
        "Wir fragen niemals nach Ihrem Passwort, Ihrer Karten-PIN oder Einmalcodes.",
      nameRequired: "Bitte geben Sie Ihren vollständigen Namen ein",
      emailRequired: "Bitte geben Sie eine gültige E-Mail-Adresse ein",
    },
    portal: {
      title: "Ihre Akten",
      newClaim: "Neuen Fall einreichen",
      emptyTitle: "Noch keine Akte verknüpft",
      emptyBody:
        "Sobald ein Fallbearbeiter Ihre Akte eröffnet, erscheint sie hier mit Status, ermitteltem Wert und den geprüften Konten.",
      agent: "Fallbearbeiter",
      updated: "Aktualisiert",
    },
    settings: {
      title: "Einstellungen",
      profile: "Profil",
      name: "Vollständiger Name",
      email: "E-Mail-Adresse",
      language: "Sprache",
      security: "Sicherheit",
      twoFactor: "Zwei-Faktor-Authentifizierung",
      twoFactorHint: "Verwalten Sie eine Authenticator-App oder einen SMS-Code.",
      save: "Speichern",
      saved: "Gespeichert",
      signOut: "Abmelden",
    },
    admin: {
      title: "Administration",
      invite: "Kunden einladen",
      inviteHint:
        "Wir senden einen sicheren Einladungslink per E-Mail. Sie sehen das Passwort nie.",
      inviteButton: "Einladung senden",
      inviteSent: "Einladung an {email} gesendet.",
      inviteFailed: "Die Einladung konnte nicht gesendet werden.",
      enquiries: "Anfragen",
      noEnquiries: "Noch keine Anfragen.",
      cases: "Kundenakten",
      role: "Rolle",
    },
    agent: {
      title: "Fallbearbeiter-Bereich",
      empty: "Keine Akten zugewiesen",
      emptyBody: "Akten, die Ihrer E-Mail-Adresse zugewiesen sind, erscheinen hier.",
      assigned: "Zugewiesene Akten",
    },
  },
};

// Dashboard namespaces are merged in rather than duplicated in the site dictionary.
for (const code of Object.keys(DASH_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], DASH_DICTIONARIES[code]);
}

for (const code of Object.keys(EXT_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], EXT_DICTIONARIES[code]);
}

for (const code of Object.keys(CRYPTO_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], CRYPTO_DICTIONARIES[code]);
}

for (const code of Object.keys(WALLET_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], WALLET_DICTIONARIES[code]);
}

for (const code of Object.keys(FORM_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], FORM_DICTIONARIES[code]);
}

for (const code of Object.keys(PREVIEW_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], PREVIEW_DICTIONARIES[code]);
}

for (const code of Object.keys(LINK_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], LINK_DICTIONARIES[code]);
}

for (const code of Object.keys(ACCOUNT_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], ACCOUNT_DICTIONARIES[code]);
}

for (const code of Object.keys(EXCHANGE_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], EXCHANGE_DICTIONARIES[code]);
}

for (const code of Object.keys(FIAT_DICTIONARIES)) {
  Object.assign(DICTIONARIES[code], FIAT_DICTIONARIES[code]);
}

function resolve(dictionary, path) {
  return path
    .split(".")
    .reduce((value, part) => (value && value[part] !== undefined ? value[part] : undefined), dictionary);
}

const LanguageContext = createContext(null);

export function LanguageProvider({ children, initialLanguage = "en" }) {
  const [language, setLanguageState] = useState(
    SUPPORTED_LANGUAGES.includes(initialLanguage) ? initialLanguage : "en",
  );

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(STORAGE_KEY);
      if (stored && DICTIONARIES[stored]) setLanguageState(stored);
    } catch {
      /* storage unavailable: stay on the default */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((code) => {
    if (!DICTIONARIES[code]) return;
    setLanguageState(code);
    try {
      window.localStorage.setItem(STORAGE_KEY, code);
      // Mirrored in a cookie so the next server render already uses it.
      document.cookie = `${LANGUAGE_COOKIE}=${code}; path=/; max-age=31536000; SameSite=Lax`;
    } catch {
      /* storage unavailable */
    }
  }, []);

  const t = useCallback(
    (key, values) => {
      let value = resolve(DICTIONARIES[language], key);
      if (value === undefined) value = resolve(DICTIONARIES.en, key);
      if (value === undefined) return key;
      if (values) {
        for (const [name, replacement] of Object.entries(values)) {
          value = value.replaceAll(`{${name}}`, String(replacement));
        }
      }
      return value;
    },
    [language],
  );

  const value = useMemo(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useI18n() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useI18n must be used within <LanguageProvider>");
  return context;
}