// The text of the legal pages. Edit the words here, the screens do not need to change.
// Have a lawyer review this text before launch.

export const SUPPORT_EMAIL = "usmanadams551@gmail.com"; // change to your real support email
const UPDATED = "1 December 2026"; // change when you edit the text

export const LEGAL_ORDER = ["terms", "privacy", "data-rights"];

export const LEGAL_DOCS = {
  terms: {
    title: "Terms of Service",
    subtitle: "Rules for using CloudVault Bank",
    icon: "file-document-outline",
    updated: UPDATED,
    intro:
      "Please read these terms carefully. By creating an account or using the CloudVault Bank app, you agree to them.",
    sections: [
      {
        heading: "1. Who we are",
        paragraphs: [
          "CloudVault Bank (\"CloudVault\", \"we\", \"us\") provides digital banking services through this mobile app. \"You\" means the person who holds a CloudVault account.",
        ],
      },
      {
        heading: "2. Your account",
        paragraphs: [
          "You must give us true and complete information when you open an account, and keep it up to date.",
          "You are responsible for everything that happens through your account. You must not let anyone else use it.",
        ],
      },
      {
        heading: "3. Keeping your account safe",
        paragraphs: ["You must keep your login details secret. This includes:"],
        bullets: [
          "your password",
          "your transaction PIN",
          "any one-time codes we send you",
          "the fingerprint or face recognition set up on your phone",
        ],
        after: [
          "CloudVault will never ask you for your password or PIN by phone, message or email. If you think someone knows your details, change them at once and contact us.",
        ],
      },
      {
        heading: "4. Transactions",
        paragraphs: [
          "When you confirm a transfer or payment with your PIN or biometrics, we treat it as an instruction from you. Once a transfer has been completed it usually cannot be reversed.",
          "Please check the account number, name and amount before you confirm. We may apply limits and fees to some transactions, and we will show any fee before you confirm.",
          "We may delay, hold or refuse a transaction if we believe it is unlawful, suspicious or put your account at risk.",
        ],
      },
      {
        heading: "5. What you must not do",
        paragraphs: ["You agree not to use CloudVault to:"],
        bullets: [
          "break any law or help someone else to do so",
          "launder money or fund illegal activity",
          "try to get into another person's account or our systems",
          "interfere with, copy or reverse-engineer the app",
        ],
      },
      {
        heading: "6. Availability of the service",
        paragraphs: [
          "We work to keep the app available at all times, but we cannot promise it will never be interrupted. Maintenance, network problems and events outside our control can affect the service.",
        ],
      },
      {
        heading: "7. Our responsibility",
        paragraphs: [
          "We are responsible for losses that we cause through our own mistake or failure to take reasonable care, as the law requires. We are not responsible for losses caused by you sharing your login details, by a phone or network fault outside our control, or by instructions you gave us by mistake.",
        ],
      },
      {
        heading: "8. Closing your account",
        paragraphs: [
          "You can ask us to close your account at any time, once any balance and pending transactions are settled. We may suspend or close an account if these terms are broken or if the law requires us to.",
        ],
      },
      {
        heading: "9. Changes to these terms",
        paragraphs: [
          "We may update these terms from time to time. When we make an important change we will tell you in the app. If you keep using CloudVault after the change, you accept the new terms.",
        ],
      },
      {
        heading: "10. Governing law",
        paragraphs: ["These terms are governed by the laws of the Federal Republic of Nigeria."],
      },
    ],
  },

  privacy: {
    title: "Privacy Policy",
    subtitle: "How we handle your information",
    icon: "shield-lock-outline",
    updated: UPDATED,
    intro:
      "Your privacy matters to us. This policy explains what information CloudVault collects, why we collect it and how we protect it.",
    sections: [
      {
        heading: "1. Information we collect",
        paragraphs: ["We collect the information needed to run your account:"],
        bullets: [
          "your name, email address, phone number, date of birth and gender",
          "identity details needed to verify you, such as your BVN or NIN",
          "your profile picture, if you add one",
          "your account details and transaction history",
          "technical details such as your device type and app version",
        ],
      },
      {
        heading: "2. How we use it",
        paragraphs: ["We use your information to:"],
        bullets: [
          "open and run your account and process your transactions",
          "confirm who you are and prevent fraud",
          "send you notices about your account and security",
          "meet our legal and regulatory duties",
          "improve the app and fix problems",
        ],
      },
      {
        heading: "3. Fingerprint and face unlock",
        paragraphs: [
          "When you use fingerprint or face unlock, your fingerprint or face is checked by your phone. It is never sent to us and we never store it. We only keep a setting that says whether you turned this feature on.",
        ],
      },
      {
        heading: "4. Who we share it with",
        paragraphs: [
          "We do not sell your information. We share it only when needed:",
        ],
        bullets: [
          "with regulators, law enforcement or courts when the law requires",
          "with banks and payment partners to complete your transfers",
          "with service providers who help us run the app, under strict confidentiality",
        ],
      },
      {
        heading: "5. How long we keep it",
        paragraphs: [
          "We keep your information while your account is open. After it is closed we keep some records for as long as the law requires us to, then we delete or anonymise them.",
        ],
      },
      {
        heading: "6. How we protect it",
        paragraphs: [
          "We use encryption, secure storage and access controls to protect your information. No system is completely risk-free, so please also protect your own phone, password and PIN.",
        ],
      },
      {
        heading: "7. Your choices",
        paragraphs: [
          "You can update some of your details in the app, turn biometric login on or off in Security, and remove your profile picture at any time. To use your other rights, see Data Protection and Your Rights.",
        ],
      },
      {
        heading: "8. Changes to this policy",
        paragraphs: [
          "We may update this policy. We will tell you in the app when we make an important change.",
        ],
      },
    ],
  },

  "data-rights": {
    title: "Data Protection & Your Rights",
    subtitle: "What you can ask us to do with your data",
    icon: "account-lock-outline",
    updated: UPDATED,
    intro:
      "CloudVault handles personal data in line with Nigerian data protection law, including the Nigeria Data Protection Act. This page explains your rights.",
    sections: [
      {
        heading: "Your rights",
        paragraphs: ["You have the right to:"],
        bullets: [
          "know what personal data we hold about you and get a copy",
          "ask us to correct data that is wrong or incomplete",
          "ask us to delete your data, where the law allows",
          "ask us to limit or stop certain uses of your data",
          "receive your data in a common format, where this applies",
          "take back a consent you gave us",
        ],
      },
      {
        heading: "When we cannot delete your data",
        paragraphs: [
          "Banks must keep some records, such as identity checks and transaction history, for a period set by law. We cannot delete these during that time, even if you ask.",
        ],
      },
      {
        heading: "How to make a request",
        paragraphs: [
          "Send your request to our support team from the email address on your account and tell us what you would like us to do. We may ask you to confirm who you are before we act. We will reply as quickly as we can and within the time the law allows.",
        ],
      },
      {
        heading: "If something goes wrong",
        paragraphs: [
          "If your personal data is put at risk, we will act quickly to limit the harm and tell you and the authorities where the law requires.",
        ],
      },
      {
        heading: "Making a complaint",
        paragraphs: [
          "If you are not happy with how we handled your data, please contact us first so we can put it right. You also have the right to complain to the Nigeria Data Protection Commission.",
        ],
      },
    ],
  },
};