import { defineFacts, type Fact } from '../facts.js';
import { BEG_EM_RICHTLINIE, KFW_358_359_MERKBLATT, KFW_358_359_MERKBLATT_2026_11_23, KFW_358_359_SEITE } from './sources.js';

/** Konditionen je Annuitätenband (KfW-Produktseite, Tabelle „Annuitätendarlehen“). */
interface AnnuityBand {
  /** Teil der Fakt-ID, z. B. „11-25-jahre“. */
  slug: string;
  /** Laufzeit im Titel, z. B. „11 bis 25 Jahre“. */
  band: string;
  /** Laufzeit im Satz (Dativ), z. B. „11 bis 25 Jahren“. */
  laufzeit: string;
  zinsbindung: string;
  /** Tilgungsfreie Anlaufzeit im Satz, z. B. „1 bis 3 Jahren“. */
  tilgungsfrei: string;
  /** Sollzins pro Jahr mit Dezimalkomma und Leerzeichen vor „%“. */
  sollzins: string;
  effektiv: string;
}

const ANNUITY_BANDS: Record<'358' | '359', AnnuityBand[]> = {
  '358': [
    { slug: '4-5-jahre', band: '4 bis 5 Jahre', laufzeit: '4 bis 5 Jahren', zinsbindung: '5 Jahre', tilgungsfrei: '1 Jahr', sollzins: '0,01 %', effektiv: '0,01 %' },
    { slug: '6-10-jahre', band: '6 bis 10 Jahre', laufzeit: '6 bis 10 Jahren', zinsbindung: '10 Jahre', tilgungsfrei: '1 bis 2 Jahren', sollzins: '1,48 %', effektiv: '1,49 %' },
    { slug: '11-25-jahre', band: '11 bis 25 Jahre', laufzeit: '11 bis 25 Jahren', zinsbindung: '10 Jahre', tilgungsfrei: '1 bis 3 Jahren', sollzins: '2,53 %', effektiv: '2,56 %' },
    { slug: '26-35-jahre', band: '26 bis 35 Jahre', laufzeit: '26 bis 35 Jahren', zinsbindung: '10 Jahre', tilgungsfrei: '1 bis 5 Jahren', sollzins: '2,68 %', effektiv: '2,71 %' },
  ],
  '359': [
    { slug: '4-5-jahre', band: '4 bis 5 Jahre', laufzeit: '4 bis 5 Jahren', zinsbindung: '5 Jahre', tilgungsfrei: '1 Jahr', sollzins: '4,40 %', effektiv: '4,49 %' },
    { slug: '6-10-jahre', band: '6 bis 10 Jahre', laufzeit: '6 bis 10 Jahren', zinsbindung: '10 Jahre', tilgungsfrei: '1 bis 2 Jahren', sollzins: '4,53 %', effektiv: '4,63 %' },
    { slug: '11-25-jahre', band: '11 bis 25 Jahre', laufzeit: '11 bis 25 Jahren', zinsbindung: '10 Jahre', tilgungsfrei: '1 bis 3 Jahren', sollzins: '4,62 %', effektiv: '4,72 %' },
    { slug: '26-35-jahre', band: '26 bis 35 Jahre', laufzeit: '26 bis 35 Jahren', zinsbindung: '10 Jahre', tilgungsfrei: '1 bis 5 Jahren', sollzins: '4,63 %', effektiv: '4,73 %' },
  ],
};

/** Endfälliges Darlehen: Laufzeit und Zinsbindung 4 bis 10 Jahre (keine Staffel auf der Seite). */
const ENDFAELLIG: Record<'358' | '359', { sollzins: string; effektiv: string }> = {
  '358': { sollzins: '2,77 %', effektiv: '2,81 %' },
  '359': { sollzins: '4,64 %', effektiv: '4,74 %' },
};

const NO_DATE_NOTE = 'Die Seite nennt keinen Stichtag; der Zinssatz wird laut Seite bei der Zusage festgelegt und gilt für die Zinsbindungsfrist.';
const NOTE_358 = `${NO_DATE_NOTE} Der Zinsvorteil bei 358 gilt nur bei einem Haushaltsjahreseinkommen bis 90.000 € (siehe kfw358-359-kreditrahmen) und nur für den Zeitraum der ersten Zinsbindungsfrist.`;

/** Fakt je Darlehensart und Laufzeitband (F2.11): Werte aus der KfW-Produktseite, Lesedatum 2026-11-29. */
function kondition(nr: '358' | '359', id: string, title: string, summary: string): Fact {
  return {
    id,
    topic: 'kredit-kfw-358-359',
    title,
    summary,
    refs: {},
    status: 'bestaetigt',
    checkedAt: '2026-11-29',
    sources: [KFW_358_359_SEITE],
    note: nr === '358' ? NOTE_358 : NO_DATE_NOTE,
  };
}

const annuityFacts = (['358', '359'] as const).flatMap((nr) =>
  ANNUITY_BANDS[nr].map((b) =>
    kondition(
      nr,
      `kfw${nr}-konditionen-${b.slug}`,
      `KfW ${nr}: Konditionen Annuitätendarlehen ${b.band}`,
      `Kredit ${nr}, Annuitätendarlehen mit ${b.laufzeit} Laufzeit, Zinsbindung ${b.zinsbindung} und tilgungsfreier Anlaufzeit von ${b.tilgungsfrei}: Sollzins ${b.sollzins} pro Jahr, effektiver Jahreszins ${b.effektiv}.`,
    ),
  ),
);

const endfaelligFacts = (['358', '359'] as const).map((nr) =>
  kondition(
    nr,
    `kfw${nr}-konditionen-endfaellig`,
    `KfW ${nr}: Konditionen endfälliges Darlehen`,
    `Kredit ${nr}, endfälliges Darlehen mit Laufzeit und Zinsbindung von 4 bis 10 Jahren: Sollzins ${ENDFAELLIG[nr].sollzins} pro Jahr, effektiver Jahreszins ${ENDFAELLIG[nr].effektiv}.`,
  ),
);

/** KfW 358/359 (Ergänzungskredit). */
export const kfw358359 = defineFacts([
  {
    id: 'kfw358-359-kreditrahmen',
    topic: 'kredit-kfw-358-359',
    title: 'KfW 358/359: Kredithöhe und Einkommensgrenze',
    summary: 'Ergänzungskredit bis 120.000 € je Wohneinheit. Der zinsverbilligte Kredit 358 gilt bis 90.000 € zu versteuerndem Haushaltseinkommen.',
    refs: { 'funding.loanMaxPerUnit': 120000, 'funding.loan358IncomeLimit': 90000 },
    status: 'bestaetigt',
    checkedAt: '2026-11-18',
    sources: [BEG_EM_RICHTLINIE, KFW_358_359_MERKBLATT],
    note: 'Richtlinie Nr. 8.5.1 (Kredithöhe) und 8.5.2 a (Zinsverbilligung bis 90.000 €).',
  },
  {
    id: 'kfw358-359-zinssaetze',
    topic: 'kredit-kfw-358-359',
    title: 'KfW 358/359: Zinssätze',
    summary:
      'Sollzins pro Jahr im Band 11 bis 25 Jahre (Zinsbindung 10 Jahre): Kredit 358 2,53 %, Kredit 359 4,62 %. Der Zinssatz wird bei der Zusage festgelegt.',
    refs: { 'financing.kfwRate358': 0.0253, 'financing.kfwRate359': 0.0462 },
    status: 'bestaetigt',
    checkedAt: '2026-11-29',
    sources: [KFW_358_359_SEITE],
    note: 'Die Referenzwerte gelten für Laufzeiten von 11 bis 25 Jahren; für die übrigen Bänder und das endfällige Darlehen siehe die Fakten kfw358-konditionen-… und kfw359-konditionen-… (F2.11). Quelle: KfW-Produktseite, Tabellen „Ergänzungskredit Plus (358)“ und „Ergänzungskredit (359)“, abgerufen 2026-11-29 (Screenshots). Die Seite nennt keinen Stichtag. Effektivzins für 11 bis 25 Jahre: 358 2,56 %, 359 4,72 %. Die bisherigen Werte 2,2 % und 4,6 % waren nicht aus einer Primärquelle belegt; 358 war interpoliert.',
  },
  ...annuityFacts,
  ...endfaelligFacts,
  {
    id: 'kfw358-359-sondertilgung',
    topic: 'kredit-kfw-358-359',
    title: 'KfW 358/359: Sondertilgung',
    summary:
      'Außerplanmäßige Tilgungen sind ab einem Mindestbetrag von 5.000 € innerhalb der ersten Zinsbindung jederzeit kostenfrei möglich. Nach Ablauf der ersten Zinsbindung nur noch vollständig und gegen Vorfälligkeitsentschädigung. Gilt auch für den Zuschuss als Sondertilgung.',
    refs: { 'financing.kfwMinPrepay': 5000 },
    status: 'bestaetigt',
    checkedAt: '2026-11-18',
    sources: [KFW_358_359_MERKBLATT],
  },
  {
    id: 'kfw358-359-laufzeit',
    topic: 'kredit-kfw-358-359',
    title: 'KfW 358/359: Laufzeit, tilgungsfreie Anlaufjahre und Zinsbindung',
    summary:
      'Mindestlaufzeit 4 Jahre. Laufzeitvarianten: bis 5 Jahre mit einem Tilgungsfreijahr; bis 10 Jahre mit Tilgung in einer Summe am Laufzeitende; bis 10 Jahre mit 1–2 Tilgungsfreijahren; bis 25 Jahre mit 1–3 Tilgungsfreijahren; bis 35 Jahre mit 1–5 Tilgungsfreijahren. Zinsbindung für die gesamte Laufzeit bei den Varianten bis 10 Jahre, bei den Varianten bis 25 und bis 35 Jahre für die ersten 10 Jahre. Rechnerfelder: financing.kfwTermYears (Laufzeit), financing.kfwGraceYears (Tilgungsfreijahre), financing.kfwFixYears (Zinsbindung).',
    refs: {},
    validFrom: '2026-09-24',
    status: 'bestaetigt',
    checkedAt: '2026-11-29',
    sources: [KFW_358_359_MERKBLATT_2026_11_23, KFW_358_359_SEITE],
  },
]);
