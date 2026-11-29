import { describe, expect, it } from 'vitest';
import { FACTS } from '../src/data/index.js';
import { defineFacts, STATUS, TOPICS } from '../src/facts.js';
import { KFW_358_359_SEITE } from '../src/data/sources.js';

/** The ten F2.11 facts: four annuity bands and one endfälliges Darlehen per Darlehensart (358 and 359). */
const konditionen = () => FACTS.filter((f) => f.id.includes('-konditionen-'));

describe('Wissensbasis: Qualität der Daten', () => {
  it('Fakt-IDs sind eindeutig', () => {
    const ids = FACTS.map((f) => f.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('jeder Feldpfad hat genau einen Referenzwert', () => {
    const keys = FACTS.flatMap((f) => Object.keys(f.refs));
    expect(keys.filter((k, i) => keys.indexOf(k) !== i)).toEqual([]);
  });

  it('jedes Thema hat mindestens einen Fakt und jeder Fakt ein bekanntes Thema', () => {
    for (const t of TOPICS) expect(FACTS.some((f) => f.topic === t), t).toBe(true);
    for (const f of FACTS) expect(TOPICS).toContain(f.topic);
  });

  it('Quellen sind https-Adressen und das Lesedatum liegt nicht nach dem Prüfdatum', () => {
    for (const f of FACTS) {
      for (const s of f.sources) {
        expect(s.url, f.id).toMatch(/^https:\/\//);
        expect(s.retrievedAt <= f.checkedAt, `${f.id}: Lesedatum ${s.retrievedAt} nach Prüfdatum ${f.checkedAt}`).toBe(true);
      }
    }
  });

  it('Gültigkeit ist in sich stimmig', () => {
    for (const f of FACTS) if (f.validFrom && f.validUntil) expect(f.validFrom <= f.validUntil, f.id).toBe(true);
  });

  it('Feldpfade haben die Form bereich.feld', () => {
    for (const f of FACTS) for (const k of Object.keys(f.refs)) expect(k, f.id).toMatch(/^[a-z][A-Za-z0-9]*\.[a-z][A-Za-z0-9]*$/);
  });

  it('F2.2 die acht Themen sind die der Anforderung, jedes mit mindestens einem Fakt', () => {
    expect([...TOPICS]).toEqual([
      'foerderung-kfw-458',
      'kredit-kfw-358-359',
      'steuer-35c',
      'darlehensrecht',
      'co2-preis',
      'gebaeudemodernisierung',
      'strom-netz',
      'umsatzsteuer',
    ]);
    const count = (t: string) => FACTS.filter((f) => f.topic === t).length;
    expect(count('strom-netz')).toBe(3);
    for (const t of ['co2-preis', 'gebaeudemodernisierung', 'umsatzsteuer']) expect(count(t), t).toBeGreaterThanOrEqual(1);
  });

  it('F2.6 jeder der fünf Rechtswerte steht in genau einem Fakt mit Status, Prüfdatum und Quelle', () => {
    for (const key of ['general.vat', 'heatPump.feedInCt', 'heatPump.smartMeterFee', 'prices.bioEnabled', 'prices.bioSteps']) {
      const facts = FACTS.filter((f) => key in f.refs);
      expect(facts, key).toHaveLength(1);
      expect(STATUS, key).toContain(facts[0].status);
      expect(facts[0].checkedAt, key).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(facts[0].sources.length, key).toBeGreaterThan(0);
    }
  });

  it('F2.7 die zwei Regeln ohne Referenzwert haben leere refs und nennen das Rechnerfeld in der summary', () => {
    const co2 = FACTS.find((f) => f.id === 'behg-co2-preiskorridor-2026')!;
    const para14a = FACTS.find((f) => f.id === 'para14a-modul-1-regel')!;
    expect(co2.refs).toEqual({});
    expect(co2.summary).toContain('prices.co2Path');
    expect(para14a.refs).toEqual({});
    expect(para14a.summary).toContain('heatPump.para14aReduction');
  });

  it('F2.7 behg-co2-preiskorridor-2026: validUntil 2026-12-31, note nennt 2027, summary nicht', () => {
    const co2 = FACTS.find((f) => f.id === 'behg-co2-preiskorridor-2026')!;
    expect(co2.validUntil).toBe('2026-12-31');
    expect(co2.note).toContain('2027');
    expect(co2.summary).not.toContain('2027');
  });

  it('F2.6 msbg30-preisobergrenze-imsys: summary nennt 130 € insgesamt und 80 € für den Netzbetreiber', () => {
    const msbg = FACTS.find((f) => f.id === 'msbg30-preisobergrenze-imsys')!;
    expect(msbg.summary).toContain('130 €');
    expect(msbg.summary).toContain('80 €');
    expect(msbg.note).toContain('130 €');
    expect(msbg.note).toContain('Höchstbetrag');
  });

  it('F2.3 Ausnahme: prices.bioSteps ist der einzige Textwert in den Referenzen, der kein Monat ist', () => {
    const texts = FACTS.flatMap((f) => Object.entries(f.refs)).filter(([, v]) => typeof v === 'string' && !/^\d{4}-\d{2}$/.test(v));
    expect(texts.map(([k]) => k)).toEqual(['prices.bioSteps']);
  });

  it('F2.9 kfw358-359-laufzeit: refs leer, validFrom 2026-09-24, Status bestätigt, Prüfdatum 2026-11-29, summary mit den Regelwerten', () => {
    const f = FACTS.find((x) => x.id === 'kfw358-359-laufzeit')!;
    expect(f.topic).toBe('kredit-kfw-358-359');
    expect(f.title).toBe('KfW 358/359: Laufzeit, tilgungsfreie Anlaufjahre und Zinsbindung');
    expect(f.refs).toEqual({});
    expect(f.validFrom).toBe('2026-09-24');
    expect(f.validUntil).toBeUndefined();
    expect(f.status).toBe('bestaetigt');
    expect(f.checkedAt).toBe('2026-11-29');
    for (const part of ['4 Jahre', '35 Jahre', 'ersten 10 Jahre']) expect(f.summary, part).toContain(part);
    for (const field of ['financing.kfwTermYears', 'financing.kfwGraceYears', 'financing.kfwFixYears']) expect(f.summary, field).toContain(field);
  });

  it('F2.9 kfw358-359-laufzeit: zwei Quellen, Merkblatt (gelesen 2026-11-23) und Produktseite (gelesen 2026-11-29)', () => {
    const f = FACTS.find((x) => x.id === 'kfw358-359-laufzeit')!;
    expect(f.sources).toHaveLength(2);
    expect(f.sources[0]).toEqual({ label: 'KfW-Merkblatt 358/359 (Stand 09/2026)', url: 'https://www.kfw.de/PDF/Download-Center/F%C3%B6rderprogramme-(Inlandsf%C3%B6rderung)/PDF-Dokumente/6000005135_M_358_359.pdf', retrievedAt: '2026-11-23' });
    expect(f.sources[1]).toEqual(FACTS.find((x) => x.id === 'kfw358-359-zinssaetze')!.sources[0]);
    expect(f.sources[1].retrievedAt).toBe('2026-11-29');
  });

  it('F2.5 kfw358-359-zinssaetze ist bestätigt, nicht mehr Sekundärquelle, mit Prüfdatum 2026-11-29 und der KfW-Produktseite als einziger Quelle', () => {
    const f = FACTS.find((x) => x.id === 'kfw358-359-zinssaetze')!;
    expect(f.status).toBe('bestaetigt');
    expect(f.checkedAt).toBe('2026-11-29');
    expect(f.sources.map((s) => s.url)).toEqual([f.sources[0].url]);
    expect(f.sources[0].label).toBe('KfW 358/359 Produktseite (Konditionentabellen 358 und 359)');
  });

  it('F2.11 zehn Konditionen-Fakten je Darlehensart: vier Annuitätenbänder und ein endfälliges Darlehen mit den erwarteten IDs', () => {
    const ids = konditionen().map((f) => f.id).sort();
    const expected = ['358', '359'].flatMap((nr) => [`kfw${nr}-konditionen-4-5-jahre`, `kfw${nr}-konditionen-6-10-jahre`, `kfw${nr}-konditionen-11-25-jahre`, `kfw${nr}-konditionen-26-35-jahre`, `kfw${nr}-konditionen-endfaellig`]);
    expect(ids).toEqual(expected.sort());
    expect(FACTS.filter((f) => f.topic === 'kredit-kfw-358-359')).toHaveLength(14);
  });

  it('F2.11 die zehn Fakten: refs leer, kein validFrom/validUntil, Status bestätigt, Prüfdatum 2026-11-29, genau eine Quelle mit Produktseiten-URL und Lesedatum 2026-11-29', () => {
    for (const f of konditionen()) {
      expect(f.refs, f.id).toEqual({});
      expect(f.validFrom, f.id).toBeUndefined();
      expect(f.validUntil, f.id).toBeUndefined();
      expect(f.status, f.id).toBe('bestaetigt');
      expect(f.checkedAt, f.id).toBe('2026-11-29');
      expect(f.sources, f.id).toEqual([KFW_358_359_SEITE]);
    }
  });

  it('F2.11 die zehn Fakten: Titel nach Muster, Annuitätsfakten nennen Annuitätendarlehen, endfällige das endfällige Darlehen', () => {
    for (const f of konditionen()) {
      const nr = f.id.slice(3, 6);
      if (f.id.endsWith('-endfaellig')) {
        expect(f.title, f.id).toBe(`KfW ${nr}: Konditionen endfälliges Darlehen`);
        expect(f.summary, f.id).toContain('endfällig');
        expect(f.summary, f.id).not.toContain('Annuitätendarlehen');
      } else {
        expect(f.title, f.id).toMatch(new RegExp(`^KfW ${nr}: Konditionen Annuitätendarlehen \\d+ bis \\d+ Jahre$`));
        expect(f.summary, f.id).toContain('Annuitätendarlehen');
        expect(f.summary, f.id).not.toContain('endfällig');
      }
    }
    expect(FACTS.find((f) => f.id === 'kfw358-konditionen-11-25-jahre')!.title).toBe('KfW 358: Konditionen Annuitätendarlehen 11 bis 25 Jahre');
    expect(FACTS.find((f) => f.id === 'kfw358-konditionen-endfaellig')!.title).toBe('KfW 358: Konditionen endfälliges Darlehen');
  });

  it('F2.11 die Zusammenfassungen bestehen aus genau einem Satz, nennen Zinsbindung, Sollzins und effektiven Jahreszins und keinen Feldpfad', () => {
    for (const f of konditionen()) {
      expect(f.summary.match(/\.(?=\s|$)/g), f.id).toHaveLength(1);
      expect(f.summary, f.id).toContain('Zinsbindung');
      expect(f.summary, f.id).toContain('Sollzins');
      expect(f.summary, f.id).toContain('effektiver Jahreszins');
      expect(f.summary, f.id).not.toContain('financing.');
      expect(f.summary, f.id).not.toContain('funding.');
    }
  });

  it('F2.11 Werte der Zusammenfassungen entsprechen der KfW-Produktseite: der ganze Satz je Fakt mit Laufzeit, Zinsbindung, Tilgungsfreijahren, Sollzins und effektivem Jahreszins', () => {
    const expected: Record<string, string> = {
      'kfw358-konditionen-4-5-jahre': 'Kredit 358, Annuitätendarlehen mit 4 bis 5 Jahren Laufzeit, Zinsbindung 5 Jahre und tilgungsfreier Anlaufzeit von 1 Jahr: Sollzins 0,01 % pro Jahr, effektiver Jahreszins 0,01 %.',
      'kfw358-konditionen-6-10-jahre': 'Kredit 358, Annuitätendarlehen mit 6 bis 10 Jahren Laufzeit, Zinsbindung 10 Jahre und tilgungsfreier Anlaufzeit von 1 bis 2 Jahren: Sollzins 1,48 % pro Jahr, effektiver Jahreszins 1,49 %.',
      'kfw358-konditionen-11-25-jahre': 'Kredit 358, Annuitätendarlehen mit 11 bis 25 Jahren Laufzeit, Zinsbindung 10 Jahre und tilgungsfreier Anlaufzeit von 1 bis 3 Jahren: Sollzins 2,53 % pro Jahr, effektiver Jahreszins 2,56 %.',
      'kfw358-konditionen-26-35-jahre': 'Kredit 358, Annuitätendarlehen mit 26 bis 35 Jahren Laufzeit, Zinsbindung 10 Jahre und tilgungsfreier Anlaufzeit von 1 bis 5 Jahren: Sollzins 2,68 % pro Jahr, effektiver Jahreszins 2,71 %.',
      'kfw358-konditionen-endfaellig': 'Kredit 358, endfälliges Darlehen mit Laufzeit und Zinsbindung von 4 bis 10 Jahren: Sollzins 2,77 % pro Jahr, effektiver Jahreszins 2,81 %.',
      'kfw359-konditionen-4-5-jahre': 'Kredit 359, Annuitätendarlehen mit 4 bis 5 Jahren Laufzeit, Zinsbindung 5 Jahre und tilgungsfreier Anlaufzeit von 1 Jahr: Sollzins 4,40 % pro Jahr, effektiver Jahreszins 4,49 %.',
      'kfw359-konditionen-6-10-jahre': 'Kredit 359, Annuitätendarlehen mit 6 bis 10 Jahren Laufzeit, Zinsbindung 10 Jahre und tilgungsfreier Anlaufzeit von 1 bis 2 Jahren: Sollzins 4,53 % pro Jahr, effektiver Jahreszins 4,63 %.',
      'kfw359-konditionen-11-25-jahre': 'Kredit 359, Annuitätendarlehen mit 11 bis 25 Jahren Laufzeit, Zinsbindung 10 Jahre und tilgungsfreier Anlaufzeit von 1 bis 3 Jahren: Sollzins 4,62 % pro Jahr, effektiver Jahreszins 4,72 %.',
      'kfw359-konditionen-26-35-jahre': 'Kredit 359, Annuitätendarlehen mit 26 bis 35 Jahren Laufzeit, Zinsbindung 10 Jahre und tilgungsfreier Anlaufzeit von 1 bis 5 Jahren: Sollzins 4,63 % pro Jahr, effektiver Jahreszins 4,73 %.',
      'kfw359-konditionen-endfaellig': 'Kredit 359, endfälliges Darlehen mit Laufzeit und Zinsbindung von 4 bis 10 Jahren: Sollzins 4,64 % pro Jahr, effektiver Jahreszins 4,74 %.',
    };
    expect(Object.keys(expected).sort()).toEqual(konditionen().map((f) => f.id).sort());
    for (const f of konditionen()) expect(f.summary, f.id).toBe(expected[f.id]);
  });

  it('F2.11 die Notiz beginnt mit dem Stichtag-Hinweis; bei 358 steht die Einkommensgrenze 90.000 € und die erste Zinsbindungsfrist, bei 359 nicht', () => {
    for (const f of konditionen()) {
      expect(f.note, f.id).toMatch(/^Die Seite nennt keinen Stichtag; der Zinssatz wird laut Seite bei der Zusage festgelegt und gilt für die Zinsbindungsfrist\./);
      if (f.id.startsWith('kfw358-')) {
        expect(f.note, f.id).toContain('90.000 €');
        expect(f.note, f.id).toContain('ersten Zinsbindungsfrist');
      } else {
        expect(f.note, f.id).not.toContain('90.000');
      }
    }
  });

  it('F2.11 Band 11 bis 25 Jahre hat die Sollzinsen der Referenzwerte in kfw358-359-zinssaetze', () => {
    const zins = FACTS.find((f) => f.id === 'kfw358-359-zinssaetze')!;
    expect(zins.refs).toEqual({ 'financing.kfwRate358': 0.0253, 'financing.kfwRate359': 0.0462 });
    expect(zins.summary).toContain('11 bis 25 Jahre');
    expect(zins.summary).not.toContain('20 Jahren');
    expect(zins.note).toContain('kfw358-konditionen-');
    expect(zins.note).toContain('kfw359-konditionen-');
    expect(FACTS.find((f) => f.id === 'kfw358-konditionen-11-25-jahre')!.summary).toContain('Sollzins 2,53 %');
    expect(FACTS.find((f) => f.id === 'kfw359-konditionen-11-25-jahre')!.summary).toContain('Sollzins 4,62 %');
  });

  it('F2.11 die Zinssatz-Fakten bleiben bestätigt mit Quelle genau der Produktseite', () => {
    const zins = FACTS.find((f) => f.id === 'kfw358-359-zinssaetze')!;
    expect(zins.status).toBe('bestaetigt');
    expect(zins.checkedAt).toBe('2026-11-29');
    expect(zins.sources).toEqual([KFW_358_359_SEITE]);
  });

  it('F2.10 kfw458-bewilligungszeitraum: refs nur funding.approvalMonths = 36, kein validFrom, Status bestätigt, Prüfdatum 2026-11-23', () => {
    const f = FACTS.find((x) => x.id === 'kfw458-bewilligungszeitraum')!;
    expect(f.topic).toBe('foerderung-kfw-458');
    expect(f.refs).toEqual({ 'funding.approvalMonths': 36 });
    expect(f.validFrom).toBeUndefined();
    expect(f.status).toBe('bestaetigt');
    expect(f.checkedAt).toBe('2026-11-23');
    for (const part of ['36 Monaten', 'ab Zusage', 'sechs Monate']) expect(f.summary, part).toContain(part);
    expect(f.note).toContain('Zusage');
    expect(f.note).toContain('A10');
  });

  it('F2.10 kfw458-bewilligungszeitraum: Quelle ist das Merkblatt 458 mit demselben Label und URL, gelesen am 2026-11-23', () => {
    const f = FACTS.find((x) => x.id === 'kfw458-bewilligungszeitraum')!;
    expect(f.sources).toEqual([{ label: 'KfW-Merkblatt 458 (Stand 09/2026)', url: 'https://www.kfw.de/PDF/Download-Center/F%C3%B6rderprogramme-(Inlandsf%C3%B6rderung)/PDF-Dokumente/6000005131_M_458.pdf', retrievedAt: '2026-11-23' }]);
  });

  it('F2.9 und F2.10 die sechs bestehenden Merkblatt-Fakten behalten Lesedatum 2026-11-11 und Prüfdatum 2026-11-18 (F2.4)', () => {
    const merkblatt = FACTS.filter((f) => !['kfw358-359-laufzeit', 'kfw458-bewilligungszeitraum'].includes(f.id) && f.sources.some((s) => s.label.includes('Merkblatt')));
    expect(merkblatt.map((f) => f.id).sort()).toEqual(['kfw358-359-kreditrahmen', 'kfw358-359-sondertilgung', 'kfw458-einkommensbonus', 'kfw458-grundfoerderung', 'kfw458-hoechstfoerdersatz', 'kfw458-klimageschwindigkeitsbonus']);
    for (const f of merkblatt) {
      expect(f.checkedAt, f.id).toBe('2026-11-18');
      for (const s of f.sources.filter((x) => x.label.includes('Merkblatt'))) expect(s.retrievedAt, f.id).toBe('2026-11-11');
    }
  });

  it('defineFacts weist ungültige Fakten mit ihrer ID zurück', () => {
    expect(() => defineFacts([{ id: 'Falsch ID', topic: 'steuer-35c', title: 't', summary: 's', status: 'annahme', checkedAt: '2026-11-18', sources: [] }])).toThrow(/Falsch ID/);
    expect(() => defineFacts([{ id: 'ok', topic: 'steuer-35c', title: 't', summary: 's', status: 'annahme', checkedAt: '18.11.2026', sources: [{ label: 'x', url: 'https://example.org', retrievedAt: '2026-11-18' }] }])).toThrow(/ok/);
  });
});
