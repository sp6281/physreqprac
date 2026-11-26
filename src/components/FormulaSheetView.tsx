import React from 'react';
import { PRACTICALS } from '../data/practicals';

const INSTRUMENTS = [
  { name: 'Metre Ruler', resolution: '1 mm (0.1 cm)', quantity: 'Length, extension, wavelength' },
  { name: 'Digital Top-Pan Balance', resolution: '0.1 g', quantity: 'Mass of solids and liquids' },
  { name: 'Measuring Cylinder (100 cm³)', resolution: '1 cm³ (read bottom of meniscus)', quantity: 'Liquid / displaced water volume' },
  { name: 'Digital Thermometer', resolution: '0.1 °C', quantity: 'Water / metal block temperature' },
  { name: 'Digital Ammeter (Series)', resolution: '0.01 A or 0.001 A', quantity: 'Electric current (I)' },
  { name: 'Digital Voltmeter (Parallel)', resolution: '0.01 V', quantity: 'Potential difference (V)' },
  { name: 'Dual Light Gates & Logger', resolution: '0.001 s', quantity: 'Velocity & acceleration (eliminates reaction time)' },
  { name: '360° Protractor', resolution: '1° (measured from normal)', quantity: 'Angles of incidence, reflection, refraction' },
];

const TERMS = [
  {
    term: 'Resolution',
    def: 'The smallest change in the quantity being measured that gives a perceptible change in the reading of an instrument (e.g. 1 mm on a metre ruler).',
  },
  {
    term: 'Zero Error',
    def: 'A systematic error where a measuring instrument gives a false non-zero reading when the true value is zero (e.g. an un-tared balance or a crocodile clip misaligned from 0 cm).',
  },
  {
    term: 'Parallax Error',
    def: 'A random/systematic reading error caused by viewing an analogue scale (ruler or liquid meniscus) from an angle rather than directly at eye level.',
  },
  {
    term: 'Repeatability',
    def: 'A measurement is repeatable if the original experimenter repeats the investigation using the same method and equipment and obtains the same or very similar results.',
  },
  {
    term: 'Reproducibility',
    def: 'A measurement is reproducible if the investigation is repeated by another person, or by using different equipment or techniques, and the same results are obtained.',
  },
  {
    term: 'Anomalous Result',
    def: 'A value in a set of results that does not fit the general pattern or trend. Anomalies should be flagged, excluded from mean calculations and lines of best fit, and repeated if possible.',
  },
];

export const FormulaSheetView: React.FC = () => {
  return (
    <div className="max-w-6xl mx-auto px-6 py-8 space-y-8">
      <div className="pb-6 border-b border-slate-200">
        <p className="text-xs font-mono text-slate-500">AQA GCSE Physics (8463) Reference</p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">
          Practical Equations &amp; Working Scientifically
        </h1>
        <p className="text-sm text-slate-600 mt-1">
          Core equations, SI units, instrument resolutions, and evaluation terminology tested across AQA Physics Paper 1 and Paper 2.
        </p>
      </div>

      {/* Equations Table */}
      <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
          <h2 className="text-sm font-semibold text-slate-900">
            Equations Across All 10 Required Practicals
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead className="bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
              <tr>
                <th className="py-2.5 px-4 font-medium">Practical</th>
                <th className="py-2.5 px-4 font-medium">Topic</th>
                <th className="py-2.5 px-4 font-medium">Core Relationship / Equation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {PRACTICALS.map((p) => (
                <tr key={p.id} className="hover:bg-slate-50/60">
                  <td className="py-2.5 px-4 font-medium text-slate-900 whitespace-nowrap">
                    RP {String(p.number).padStart(2, '0')} · {p.shortTitle}
                  </td>
                  <td className="py-2.5 px-4 text-xs text-slate-600 whitespace-nowrap">
                    {p.topic} ({p.paper})
                  </td>
                  <td className="py-2.5 px-4 font-mono text-xs text-blue-800">{p.equation}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Two Column Reference: Instrument Resolution + Working Scientifically */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
            <h2 className="text-sm font-semibold text-slate-900">
              Standard Lab Instrument Resolution
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {INSTRUMENTS.map((inst) => (
              <div key={inst.name} className="px-5 py-3 flex items-start justify-between gap-4">
                <div>
                  <div className="text-sm font-medium text-slate-900">{inst.name}</div>
                  <div className="text-xs text-slate-500 mt-0.5">{inst.quantity}</div>
                </div>
                <div className="text-xs font-mono text-slate-700 text-right shrink-0">
                  {inst.resolution}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-slate-200 bg-slate-50/70">
            <h2 className="text-sm font-semibold text-slate-900">
              Working Scientifically Glossary
            </h2>
          </div>
          <div className="divide-y divide-slate-100">
            {TERMS.map((item) => (
              <div key={item.term} className="px-5 py-3">
                <div className="text-sm font-semibold text-slate-900">{item.term}</div>
                <p className="text-xs text-slate-600 mt-1 leading-relaxed">{item.def}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
};
