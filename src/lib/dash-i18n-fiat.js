// Vocabulary for turning cryptocurrency into fiat on a crypto-friendly bank
// account the desk opened for the client.
const en = {
  fx: {
    nav: "Exchange Fiat",
    title: "Exchange Fiat",
    subtitle:
      "Turn the crypto on your account into fiat and have it credited to a crypto-friendly bank account: choose the wallet, the bank, then the amount and the currency.",
    to: "To",
    bank: "Bank account",
    currency: "Currency",
    receive: "You receive",
    chooseBank: "Choose a bank account",
    noBanks: "No crypto friendly banks found",
    noBanksBody:
      "Once a crypto-friendly bank account you requested is open, you can exchange crypto into it here.",
    historyTitle: "Fiat exchange history",
    historySubtitle: "Every fiat exchange you requested, newest first.",
    historyEmpty: "No fiat exchange yet",
    historyEmptyBody: "The fiat exchanges you request are listed here with their status.",
    colBank: "Bank",
  },
};

const fr = {
  fx: {
    nav: "Échanger en fiat",
    title: "Échange en fiat",
    subtitle:
      "Convertissez la crypto de votre compte en monnaie fiat et faites-la créditer sur un compte bancaire crypto-friendly : choisissez le portefeuille, la banque, puis le montant et la devise.",
    to: "Vers",
    bank: "Compte bancaire",
    currency: "Devise",
    receive: "Vous recevez",
    chooseBank: "Choisissez un compte bancaire",
    noBanks: "Aucune banque crypto-friendly trouvée",
    noBanksBody:
      "Dès qu'un compte bancaire crypto-friendly que vous avez demandé est ouvert, vous pouvez y échanger de la crypto.",
    historyTitle: "Historique des échanges fiat",
    historySubtitle: "Chaque échange fiat demandé, du plus récent au plus ancien.",
    historyEmpty: "Aucun échange fiat",
    historyEmptyBody: "Les échanges fiat demandés apparaissent ici avec leur statut.",
    colBank: "Banque",
  },
};

const de = {
  fx: {
    nav: "Fiat tauschen",
    title: "Fiat-Tausch",
    subtitle:
      "Wandeln Sie die Krypto auf Ihrem Konto in Fiat um und lassen Sie sie einem crypto-freundlichen Bankkonto gutschreiben: Wählen Sie Wallet, Bank, dann Betrag und Währung.",
    to: "Nach",
    bank: "Bankkonto",
    currency: "Währung",
    receive: "Sie erhalten",
    chooseBank: "Bankkonto wählen",
    noBanks: "Keine crypto-freundlichen Banken gefunden",
    noBanksBody:
      "Sobald ein von Ihnen beantragtes crypto-freundliches Bankkonto eröffnet ist, können Sie hier Krypto dorthin tauschen.",
    historyTitle: "Fiat-Tauschverlauf",
    historySubtitle: "Jeder angeforderte Fiat-Tausch, neueste zuerst.",
    historyEmpty: "Noch kein Fiat-Tausch",
    historyEmptyBody: "Angeforderte Fiat-Tausche erscheinen hier mit ihrem Status.",
    colBank: "Bank",
  },
};

export const FIAT_DICTIONARIES = { en, fr, de };