import { useState } from "react";
import {
  ResponsiveContainer, ComposedChart, BarChart, Bar, Line, Scatter,
  XAxis, YAxis, CartesianGrid, Tooltip, Legend, ReferenceLine, Cell,
} from "recharts";

/* ───── Palette (warm cream, matching CFdesigns family) ───── */
const C = {
  bg: "#f5f0e8", surface: "#ebe5d9", card: "#ffffff",
  border: "#d4cbbf", white: "#1a1612", text: "#3d3529",
  textSoft: "#6b5f52", textDim: "#998d7e",
  copper: "#b5632e", copperDim: "rgba(181,99,46,0.08)",
  rose: "#c0392b", roseDim: "rgba(192,57,43,0.06)",
  blue: "#2c6fad", blueDim: "rgba(44,111,173,0.06)",
  amber: "#a67c28", amberDim: "rgba(166,124,40,0.08)",
  violet: "#7c5cbf", violetDim: "rgba(124,92,191,0.06)",
  green: "#2d7d46", greenDim: "rgba(45,125,70,0.08)",
};

const fmt = (n, d = 0) =>
  Number(n).toLocaleString("en-NZ", { minimumFractionDigits: d, maximumFractionDigits: d });

/* ═══════════════════════════════════════════════════════════════
   PROJECT PARAMETERS (illustrative — see Assumptions table)
   ═══════════════════════════════════════════════════════════════ */
const P = {
  eta: 0.75,        // baseline coal boiler seasonal efficiency (measured)
  spf: 3.20,        // heat pump seasonal performance factor (measured)
  ncvCoal: 22.0,    // GJ per tonne, sub-bituminous
  efCoal: 0.091,    // t CO2e per GJ coal energy input
  efGrid: 0.10,     // kg CO2e per kWh delivered electricity
  priceCoal: 220,   // NZ$ per tonne delivered
  priceEts: 55,     // NZ$ per t CO2e (NZ ETS)
  priceElec: 0.15,  // NZ$ per kWh, large industrial
  hddTypical: 954,  // Wellington typical-year HDD (base 15 °C)
  hddReport: 1020,  // reporting-period HDD
  qRP: 8300,        // GJ useful heat delivered in reporting period (metered)
  baseLoad: 250,    // GJ/month weather-independent heat (DHW + process)
  slope: 5.2,       // GJ per HDD (heat demand sensitivity)
};

/* Derived reporting-period figures */
const coalGJ = P.qRP / P.eta;                    // 11,067 GJ coal that would have been burned
const coalT = coalGJ / P.ncvCoal;                // 503 t coal avoided
const coalCO2 = coalGJ * P.efCoal;               // 1,007 t CO2e counterfactual
const elecGJ = P.qRP / P.spf;                    // 2,594 GJ electricity
const elecKWh = elecGJ * 277.778;                // 720,500 kWh metered
const elecCO2 = (elecKWh * P.efGrid) / 1000;     // 72 t CO2e actual
const avoidedCO2 = coalCO2 - elecCO2;            // 935 t CO2e avoided
const lossGJ = coalGJ - P.qRP;                   // 2,767 GJ flue/standing losses
const ambientGJ = P.qRP - elecGJ;                // 5,706 GJ harvested from ambient

const coalCost = Math.round(coalT) * P.priceCoal;       // $110,660 fuel
const etsCost = Math.round(coalCO2) * P.priceEts;       // $55,385 ETS exposure avoided
const coalSideCost = coalCost + etsCost;
const elecCost = Math.round(elecKWh * P.priceElec);     // $108,073
const netSaving = coalSideCost - elecCost;              // ~$58,000/yr

/* ───── Chart data ───── */
const climate = [
  { m: "Jan", t: 16.9, hdd: 0 }, { m: "Feb", t: 17.0, hdd: 0 },
  { m: "Mar", t: 16.0, hdd: 0 }, { m: "Apr", t: 13.7, hdd: 39 },
  { m: "May", t: 11.4, hdd: 112 }, { m: "Jun", t: 9.4, hdd: 168 },
  { m: "Jul", t: 8.5, hdd: 202 }, { m: "Aug", t: 9.2, hdd: 180 },
  { m: "Sep", t: 10.7, hdd: 129 }, { m: "Oct", t: 12.2, hdd: 87 },
  { m: "Nov", t: 13.7, hdd: 39 }, { m: "Dec", t: 15.4, hdd: 0 },
];

const baseline = [
  { m: "Jan", hdd: 0, meas: 262, model: 250 },
  { m: "Feb", hdd: 0, meas: 244, model: 250 },
  { m: "Mar", hdd: 0, meas: 255, model: 250 },
  { m: "Dec", hdd: 0, meas: 258, model: 250 },
  { m: "Apr", hdd: 39, meas: 445, model: 453 },
  { m: "Nov", hdd: 39, meas: 460, model: 453 },
  { m: "Oct", hdd: 87, meas: 690, model: 702 },
  { m: "May", hdd: 112, meas: 855, model: 832 },
  { m: "Sep", hdd: 129, meas: 935, model: 921 },
  { m: "Jun", hdd: 168, meas: 1110, model: 1124 },
  { m: "Aug", hdd: 180, meas: 1165, model: 1186 },
  { m: "Jul", hdd: 202, meas: 1320, model: 1300 },
];

const emissionsData = [
  { name: "Counterfactual coal boiler", co2: Math.round(coalCO2), fill: C.rose },
  { name: "Actual heat pump", co2: Math.round(elecCO2), fill: C.green },
];

const purchasedEnergy = [
  { name: "Coal pathway", purchased: Math.round(coalGJ), free: 0 },
  { name: "Heat pump pathway", purchased: Math.round(elecGJ), free: Math.round(ambientGJ) },
];

const costData = [
  { name: "Coal (counterfactual)", fuel: Math.round(coalCost), ets: Math.round(etsCost) },
  { name: "Heat pump (actual)", fuel: Math.round(elecCost), ets: 0 },
];

/* ═══════════════════════════════════════════════════════════════
   SMALL PRESENTATION HELPERS
   ═══════════════════════════════════════════════════════════════ */
function SectionTitle({ kicker, children, color = C.copper }) {
  return (
    <>
      <div style={{ fontSize: 11, letterSpacing: 4, color, fontWeight: 600, textTransform: "uppercase", marginBottom: 10, marginTop: 8, fontFamily: "'IBM Plex Mono', monospace" }}>
        {kicker}
      </div>
      <h2 style={{ fontSize: 23, fontWeight: 700, color: C.white, margin: "0 0 16px" }}>{children}</h2>
    </>
  );
}

function Calc({ title, children }) {
  return (
    <div style={{ background: C.surface, border: `1px solid ${C.border}`, borderRadius: 8, padding: "18px 22px", margin: "16px 0" }}>
      <div style={{ fontSize: 10, fontWeight: 700, color: C.amber, textTransform: "uppercase", letterSpacing: 1.5, marginBottom: 10 }}>
        Sample calculation · {title}
      </div>
      <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 13, color: C.text, lineHeight: 2 }}>
        {children}
      </div>
    </div>
  );
}

function Stat({ value, unit, label, color = C.copper }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 8, padding: "16px 18px", borderTop: `3px solid ${color}` }}>
      <div style={{ fontSize: 26, fontWeight: 700, color, fontFamily: "'IBM Plex Mono', monospace", lineHeight: 1.1 }}>
        {value}<span style={{ fontSize: 13, color: C.textDim, marginLeft: 4 }}>{unit}</span>
      </div>
      <div style={{ fontSize: 12, color: C.textSoft, marginTop: 6, lineHeight: 1.4 }}>{label}</div>
    </div>
  );
}

function ChartFrame({ title, note, children }) {
  return (
    <div style={{ background: C.card, border: `1px solid ${C.border}`, borderRadius: 10, padding: "20px 20px 12px", margin: "20px 0" }}>
      <div style={{ fontSize: 14, fontWeight: 700, color: C.white, marginBottom: note ? 2 : 14 }}>{title}</div>
      {note && <div style={{ fontSize: 12, color: C.textDim, marginBottom: 14, lineHeight: 1.5 }}>{note}</div>}
      {children}
    </div>
  );
}

const tipStyle = { background: C.white, border: "none", borderRadius: 6, fontSize: 12 };
const tipLabel = { color: "#f5f0e8" };
const tipItem = { color: "#f5f0e8" };

/* ═══════════════════════════════════════════════════════════════
   MAIN PAGE
   ═══════════════════════════════════════════════════════════════ */
export default function CoalToHeatPump({ onBack }) {
  const [openDim, setOpenDim] = useState("boundary");

  const dims = [
    {
      id: "boundary", color: C.rose, title: "Boundary",
      q: "What does the measurement capture?",
      body: "A fuel switch breaks the usual whole-facility shortcut: you cannot subtract kWh of electricity from tonnes of coal. The boundary is therefore drawn around the heat plant, and the common currency is useful heat delivered (GJ thermal) measured at the distribution header — the service that both the old boiler and the new heat pump must supply. Heat out is invariant to the heat source; that invariance is what makes the counterfactual possible.",
      tag: "Heat-plant boundary · useful heat delivered (GJ) as the common variable",
    },
    {
      id: "model", color: C.blue, title: "Model Form",
      q: "How is the counterfactual constructed?",
      body: "Hybrid. A statistical regression links monthly useful heat to Wellington heating degree days, normalising the service demand for weather. An engineering layer then converts that heat into the coal that would have been burned (÷ measured boiler efficiency) and into emissions and cost (× published factors). Statistics fix the load; physics fixes the fuel. Because both heat output and coal input are metered through the baseline year, the boiler efficiency is measured rather than stipulated.",
      tag: "Hybrid · weather regression for load + engineering conversion for fuel",
    },
    {
      id: "duration", color: C.amber, title: "Duration",
      q: "How much data is needed?",
      body: "Twelve months of baseline metering spanning a full Wellington heating season (the demand is overwhelmingly winter-weighted, May–September), then twelve months of reporting. The baseline must carry both a heat meter and coal-delivery records simultaneously so the boiler efficiency is observed under real load, not assumed from a nameplate.",
      tag: "12 months baseline + 12 months reporting · full heating season",
    },
  ];

  return (
    <div style={{ background: C.bg, minHeight: "100vh", fontFamily: "'IBM Plex Sans', sans-serif", color: C.text }}>
      <link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@300;400;500;600;700&family=IBM+Plex+Sans:wght@300;400;500;600;700&display=swap" rel="stylesheet" />

      {/* top bar */}
      <div style={{ display: "flex", alignItems: "center", padding: "10px 24px", borderBottom: `1px solid ${C.border}`, background: C.surface }}>
        <button onClick={onBack} style={{ background: "none", border: "none", cursor: "pointer", color: C.copper, fontSize: 13, fontWeight: 600, fontFamily: "'IBM Plex Sans'", padding: 0 }}>← IPMVP Reference</button>
        <span style={{ color: C.border, margin: "0 12px" }}>|</span>
        <span style={{ fontSize: 12, color: C.textDim }}>Worked M&V Plan · Coal Boiler → Heat Pump</span>
      </div>

      {/* hero */}
      <div style={{ borderBottom: `1px solid ${C.border}`, padding: "56px 32px 48px", background: `linear-gradient(180deg, ${C.surface} 0%, ${C.bg} 100%)` }}>
        <div style={{ maxWidth: 820, margin: "0 auto" }}>
          <div style={{ fontSize: 11, letterSpacing: 5, color: C.amber, fontWeight: 600, textTransform: "uppercase", marginBottom: 18, fontFamily: "'IBM Plex Mono', monospace" }}>
            Worked Example · EECA Process-Heat Decarbonisation
          </div>
          <h1 style={{ fontSize: 33, fontWeight: 700, color: C.white, margin: "0 0 18px", letterSpacing: -0.5, lineHeight: 1.2 }}>
            Measurement &amp; Verification Plan:<br />Coal Boiler → Electric Heat Pump
          </h1>
          <p style={{ fontSize: 16, color: C.textSoft, lineHeight: 1.75, maxWidth: 640, margin: 0 }}>
            A complete M&amp;V plan for a Wellington site replacing a sub-bituminous coal boiler with a high-temperature
            electric heat pump under EECA co-funding (GIDI-style). The plan is built in Counterfactual Designs terms —
            <strong style={{ color: C.text }}> Boundary, Model Form, Duration</strong> — and answers one question:
            <em> what fuel, cost and carbon would the coal boiler have produced to deliver the same heat?</em>
          </p>
        </div>
      </div>

      <div style={{ maxWidth: 820, margin: "0 auto", padding: "40px 32px 72px" }}>

        {/* headline results */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 12, marginBottom: 40 }}>
          <Stat value={fmt(avoidedCO2)} unit="t CO₂e/yr" label="Avoided emissions (≈ 93% reduction)" color={C.green} />
          <Stat value={fmt(coalT)} unit="t/yr" label="Coal no longer burned" color={C.rose} />
          <Stat value={fmt(elecKWh / 1000)} unit="MWh/yr" label="Electricity drawn (metered)" color={C.blue} />
          <Stat value={"$" + fmt(netSaving / 1000)} unit="k/yr" label="Net operating saving (incl. ETS)" color={C.amber} />
        </div>

        {/* 1. Project context */}
        <SectionTitle kicker="1 · Project Context">The site and the intervention</SectionTitle>
        <p style={{ fontSize: 15, color: C.text, lineHeight: 1.75, marginBottom: 14 }}>
          A Wellington facility runs a sub-bituminous coal boiler (~1.5 MW<sub>th</sub>) supplying hot water for space
          heating, domestic hot water and a light process load. The energy conservation measure replaces the boiler with
          an air-to-water high-temperature heat pump delivering ~70 °C flow. EECA co-funds the capital under its
          process-heat decarbonisation programme; in return the project must <strong>verify the energy and carbon
          savings</strong> with a documented M&amp;V plan.
        </p>
        <div style={{ background: C.blueDim, border: `1px solid ${C.blue}30`, borderRadius: 8, padding: "16px 20px", marginBottom: 12 }}>
          <p style={{ fontSize: 14, color: C.text, lineHeight: 1.7, margin: 0 }}>
            <strong style={{ color: C.blue }}>The reporting metric is carbon, not energy.</strong> A heat pump uses far
            fewer joules of <em>purchased</em> energy than a coal boiler because it harvests most of its output from ambient
            air. Reporting "energy saved" alone would be misleading — useful heat is unchanged. The deliverable EECA cares
            about is <strong>tonnes of CO₂e avoided</strong>, with energy and cost as supporting figures.
          </p>
        </div>

        {/* 2. The counterfactual question */}
        <div style={{ marginTop: 40 }}>
          <SectionTitle kicker="2 · The Counterfactual">What would have happened without the project?</SectionTitle>
        </div>
        <p style={{ fontSize: 15, color: C.text, lineHeight: 1.75, marginBottom: 8 }}>
          The intervention does not change the heat the building needs — winter is still winter. What changes is how that
          heat is produced. So the counterfactual is not "the building's energy use"; it is the <strong>coal boiler that
          no longer exists</strong>, run against the conditions of the reporting period:
        </p>
        <div style={{ background: "linear-gradient(135deg, #2c2418 0%, #3d3529 100%)", borderRadius: 10, padding: "24px 28px", margin: "16px 0 8px", border: `1px solid ${C.border}` }}>
          <div style={{ fontFamily: "'IBM Plex Mono', monospace", fontSize: 15, color: "#f5f0e8", lineHeight: 1.9, textAlign: "center" }}>
            Avoided&nbsp;CO₂e = <span style={{ color: "#e8a87c" }}>Emissions<sub>counterfactual&nbsp;coal</sub>(weather<sub>RP</sub>)</span> − <span style={{ color: "#9ccc9c" }}>Emissions<sub>actual&nbsp;heat&nbsp;pump</sub></span>
          </div>
        </div>
        <p style={{ fontSize: 13, color: C.textDim, lineHeight: 1.7, marginBottom: 8 }}>
          The first term is reconstructed from a weather-normalised model of heat demand and the measured baseline boiler
          efficiency. The second term is metered directly. The whole plan exists to make each term defensible.
        </p>

        {/* 3. Three-dimension design */}
        <div style={{ marginTop: 40 }}>
          <SectionTitle kicker="3 · Design" color={C.violet}>The three-dimension design</SectionTitle>
        </div>
        <p style={{ fontSize: 15, color: C.text, lineHeight: 1.75, marginBottom: 18 }}>
          Every M&amp;V design is located by three independent decisions. Here is where this project sits, and why the fuel
          switch forces each choice.
        </p>
        {dims.map((d) => {
          const open = openDim === d.id;
          return (
            <div key={d.id} style={{ background: C.card, border: `1px solid ${open ? d.color : C.border}`, borderRadius: 8, marginBottom: 12, overflow: "hidden", transition: "border-color 0.2s" }}>
              <div onClick={() => setOpenDim(open ? null : d.id)} style={{ padding: "16px 22px", cursor: "pointer", display: "flex", alignItems: "center", justifyContent: "space-between" }}>
                <div>
                  <div style={{ fontSize: 16, fontWeight: 700, color: C.white }}>{d.title}</div>
                  <div style={{ fontSize: 12, color: C.textDim, marginTop: 2 }}>{d.q}</div>
                </div>
                <div style={{ fontSize: 18, color: C.textDim, transform: open ? "rotate(180deg)" : "none", transition: "transform 0.2s" }}>▾</div>
              </div>
              {open && (
                <div style={{ padding: "0 22px 20px", borderTop: `1px solid ${C.border}` }}>
                  <p style={{ fontSize: 14, color: C.text, lineHeight: 1.75, margin: "16px 0 14px" }}>{d.body}</p>
                  <div style={{ display: "inline-block", fontSize: 12, fontWeight: 600, color: d.color, background: `${d.color}10`, border: `1px solid ${d.color}25`, borderRadius: 6, padding: "8px 14px" }}>
                    {d.tag}
                  </div>
                </div>
              )}
            </div>
          );
        })}
        <div style={{ background: C.amberDim, border: `1px solid ${C.amber}30`, borderRadius: 8, padding: "14px 18px", marginTop: 12 }}>
          <p style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.65, margin: 0 }}>
            <strong style={{ color: C.text }}>IPMVP cross-reference (for contract language):</strong> this design reads as a
            retrofit-isolation boundary with continuous metering and a regression baseline — closest to Option B, with the
            engineering fuel conversion borrowing from Option A's stipulation logic and Option D's physics. The Counterfactual
            Designs frame describes it without forcing it into one lettered box.
          </p>
        </div>

        {/* 4. Wellington weather */}
        <div style={{ marginTop: 44 }}>
          <SectionTitle kicker="4 · Independent Variable" color={C.blue}>Wellington weather drives the load</SectionTitle>
        </div>
        <p style={{ fontSize: 15, color: C.text, lineHeight: 1.75, marginBottom: 6 }}>
          Heat demand tracks outdoor temperature. We use NIWA monthly mean temperatures for Wellington (Kelburn) and convert
          them to <strong>heating degree days at a 15 °C base</strong>, the balance point that best separates the building's
          weather-driven heating from its constant baseload. Wellington's mild maritime climate concentrates almost all
          heating into May–September.
        </p>
        <Calc title="heating degree days">
          HDD<sub>month</sub> = max(0, 15 °C − T̄<sub>month</sub>) × days<br />
          July: (15 − 8.5) × 31 = <strong>201.5 ≈ 202 HDD</strong><br />
          January: (15 − 16.9) &lt; 0 → <strong>0 HDD</strong> (no heating)<br />
          Annual total (typical year): <strong>{fmt(P.hddTypical)} HDD₁₅</strong>
        </Calc>
        <ChartFrame title="Wellington monthly climate (NIWA, Kelburn)" note="Mean temperature (line) against heating degree days, base 15 °C (bars). Heating load is overwhelmingly a winter phenomenon.">
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={climate} margin={{ top: 10, right: 12, left: -8, bottom: 0 }}>
              <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="m" tick={{ fontSize: 11, fill: C.textSoft }} />
              <YAxis yAxisId="l" tick={{ fontSize: 11, fill: C.textSoft }} label={{ value: "HDD₁₅", angle: -90, position: "insideLeft", fill: C.textDim, fontSize: 11 }} />
              <YAxis yAxisId="r" orientation="right" tick={{ fontSize: 11, fill: C.textSoft }} domain={[0, 20]} label={{ value: "°C", angle: 90, position: "insideRight", fill: C.textDim, fontSize: 11 }} />
              <Tooltip contentStyle={tipStyle} labelStyle={tipLabel} itemStyle={tipItem} />
              <Bar yAxisId="l" dataKey="hdd" name="HDD₁₅" fill={C.blue} radius={[3, 3, 0, 0]} />
              <Line yAxisId="r" dataKey="t" name="Mean temp (°C)" stroke={C.copper} strokeWidth={2.5} dot={{ r: 3 }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <ReferenceLine yAxisId="r" y={15} stroke={C.amber} strokeDasharray="4 4" label={{ value: "15 °C base", fill: C.amber, fontSize: 10, position: "insideTopRight" }} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartFrame>

        {/* 5. Baseline model */}
        <div style={{ marginTop: 44 }}>
          <SectionTitle kicker="5 · Baseline Model" color={C.copper}>Constructing the counterfactual load</SectionTitle>
        </div>
        <p style={{ fontSize: 15, color: C.text, lineHeight: 1.75, marginBottom: 6 }}>
          During the baseline year a heat meter on the distribution header records monthly useful heat delivered. Regressing
          that against HDD gives a two-parameter heating model: a weather-independent baseload (DHW + process) plus a slope
          that scales with the cold.
        </p>
        <Calc title="baseline heat-demand regression">
          Q̂<sub>useful</sub> (GJ/month) = <strong>{P.baseLoad}</strong> + <strong>{P.slope}</strong> × HDD₁₅<br />
          <span style={{ color: C.textDim }}>baseload (DHW + process)</span> = 250 GJ/mo&nbsp;&nbsp;|&nbsp;&nbsp;<span style={{ color: C.textDim }}>slope</span> = 5.2 GJ/HDD<br />
          Fit: R² = <strong>0.999</strong> · CV(RMSE) = <strong>2.3%</strong> · NMBE ≈ <strong>0.1%</strong><br />
          <span style={{ color: C.green }}>Comfortably inside ASHRAE Guideline 14 monthly thresholds (CV(RMSE) ≤ 15%, |NMBE| ≤ 5%).</span><br />
          Annual useful heat (typical year) = 250×12 + 5.2×954 ≈ <strong>{fmt(P.baseLoad * 12 + P.slope * P.hddTypical)} GJ</strong>
        </Calc>
        <ChartFrame title="Baseline regression — useful heat vs heating degree days" note="Each point is a metered month of the baseline year. The line is the fitted counterfactual model. The intercept is the weather-independent baseload; the slope is the heating sensitivity.">
          <ResponsiveContainer width="100%" height={300}>
            <ComposedChart data={baseline} margin={{ top: 10, right: 16, left: 0, bottom: 14 }}>
              <CartesianGrid stroke={C.border} strokeDasharray="3 3" />
              <XAxis type="number" dataKey="hdd" tick={{ fontSize: 11, fill: C.textSoft }} label={{ value: "Heating degree days (base 15 °C)", position: "insideBottom", offset: -8, fill: C.textDim, fontSize: 12 }} domain={[0, 215]} />
              <YAxis tick={{ fontSize: 11, fill: C.textSoft }} label={{ value: "Useful heat (GJ/mo)", angle: -90, position: "insideLeft", fill: C.textDim, fontSize: 12 }} domain={[0, 1400]} />
              <Tooltip contentStyle={tipStyle} labelStyle={tipLabel} itemStyle={tipItem} cursor={{ stroke: C.border }} />
              <Line dataKey="model" name="Counterfactual model" stroke={C.copper} strokeWidth={2.5} dot={false} />
              <Scatter dataKey="meas" name="Metered heat" fill={C.blue} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </ChartFrame>

        <div style={{ background: C.greenDim, border: `1px solid ${C.green}30`, borderRadius: 8, padding: "16px 20px", margin: "18px 0" }}>
          <div style={{ fontSize: 13, fontWeight: 700, color: C.green, marginBottom: 6 }}>Why this baseline is unusually strong</div>
          <p style={{ fontSize: 14, color: C.text, lineHeight: 1.7, margin: 0 }}>
            Because the baseline year carries <em>both</em> a heat meter (output) and coal-delivery records (input), the boiler
            efficiency is <strong>measured, not stipulated</strong>: η = heat out ÷ coal energy in. That single move converts the
            most uncertain parameter in a fuel-switch counterfactual from an assumption into an observation.
          </p>
          <Calc title="measured boiler efficiency">
            Baseline coal energy in (records) = 10,620 GJ &nbsp;|&nbsp; baseline heat out (meter) = 7,965 GJ<br />
            η = 7,965 ÷ 10,620 = <strong>0.75</strong> &nbsp;(75% seasonal efficiency — typical of an ageing coal boiler)
          </Calc>
        </div>

        {/* 6. Counterfactual & savings */}
        <div style={{ marginTop: 44 }}>
          <SectionTitle kicker="6 · Savings" color={C.green}>Counterfactual vs actual — the reporting period</SectionTitle>
        </div>
        <p style={{ fontSize: 15, color: C.text, lineHeight: 1.75, marginBottom: 6 }}>
          In the reporting year the heat meter records <strong>{fmt(P.qRP)} GJ</strong> of useful heat (a slightly colder winter
          than typical, {fmt(P.hddReport)} HDD). We run the counterfactual coal boiler against that same delivered heat, and
          meter the heat pump directly.
        </p>

        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14, margin: "14px 0" }}>
          <Calc title="counterfactual coal boiler">
            Coal energy = Q ÷ η<br />
            = {fmt(P.qRP)} ÷ 0.75 = <strong>{fmt(coalGJ)} GJ</strong><br />
            Coal mass = {fmt(coalGJ)} ÷ 22 = <strong>{fmt(coalT)} t</strong><br />
            Emissions = {fmt(coalGJ)} × 0.091<br />
            = <strong style={{ color: C.rose }}>{fmt(coalCO2)} t CO₂e</strong>
          </Calc>
          <Calc title="actual heat pump">
            Electricity = Q ÷ SPF<br />
            = {fmt(P.qRP)} ÷ 3.20 = {fmt(elecGJ)} GJ<br />
            = <strong>{fmt(elecKWh)} kWh</strong> (metered)<br />
            Emissions = {fmt(elecKWh)} × 0.10 kg<br />
            = <strong style={{ color: C.green }}>{fmt(elecCO2)} t CO₂e</strong>
          </Calc>
        </div>
        <Calc title="avoided emissions (the reported result)">
          Avoided CO₂e = {fmt(coalCO2)} − {fmt(elecCO2)} = <strong style={{ color: C.green, fontSize: 15 }}>{fmt(avoidedCO2)} t CO₂e / year</strong>
          &nbsp;&nbsp;({fmt((avoidedCO2 / coalCO2) * 100, 0)}% reduction)<br />
          <span style={{ color: C.textDim }}>SPF verification: {fmt(P.qRP)} GJ heat ÷ {fmt(elecGJ)} GJ electricity = measured SPF <strong>3.20</strong> (meets design).</span>
        </Calc>

        <ChartFrame title="Annual CO₂e — counterfactual coal boiler vs actual heat pump" note="The headline EECA result. Same heat delivered; emissions fall by roughly 93% because NZ grid electricity is largely renewable and the heat pump multiplies each kWh into ~3.2 kWh of heat.">
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={emissionsData} margin={{ top: 20, right: 16, left: 0, bottom: 0 }} layout="vertical">
              <CartesianGrid stroke={C.border} strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" tick={{ fontSize: 11, fill: C.textSoft }} label={{ value: "t CO₂e / year", position: "insideBottom", offset: -2, fill: C.textDim, fontSize: 11 }} />
              <YAxis type="category" dataKey="name" width={150} tick={{ fontSize: 11, fill: C.textSoft }} />
              <Tooltip contentStyle={tipStyle} labelStyle={tipLabel} itemStyle={tipItem} cursor={{ fill: C.copperDim }} />
              <Bar dataKey="co2" name="t CO₂e/yr" radius={[0, 4, 4, 0]}>
                {emissionsData.map((e, i) => <Cell key={i} fill={e.fill} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>

        <ChartFrame title="Purchased energy input — the heat-pump advantage" note="Same 8,300 GJ of useful heat. The coal boiler must purchase every joule (plus losses); the heat pump purchases only electricity and harvests the rest from ambient air for free.">
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={purchasedEnergy} margin={{ top: 10, right: 16, left: 0, bottom: 0 }}>
              <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: C.textSoft }} />
              <YAxis tick={{ fontSize: 11, fill: C.textSoft }} label={{ value: "GJ / year", angle: -90, position: "insideLeft", fill: C.textDim, fontSize: 11 }} />
              <Tooltip contentStyle={tipStyle} labelStyle={tipLabel} itemStyle={tipItem} cursor={{ fill: C.copperDim }} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="purchased" stackId="a" name="Purchased energy" fill={C.copper} radius={[0, 0, 0, 0]} />
              <Bar dataKey="free" stackId="a" name="Free ambient heat" fill="#9ccc9c" radius={[4, 4, 0, 0]} />
              <ReferenceLine y={P.qRP} stroke={C.rose} strokeDasharray="5 4" label={{ value: "useful heat 8,300 GJ", fill: C.rose, fontSize: 10, position: "insideTopLeft" }} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>

        {/* 7. Economics */}
        <div style={{ marginTop: 44 }}>
          <SectionTitle kicker="7 · Economics" color={C.amber}>Cost — and why carbon leads the business case</SectionTitle>
        </div>
        <p style={{ fontSize: 15, color: C.text, lineHeight: 1.75, marginBottom: 6 }}>
          On fuel alone, electricity is not dramatically cheaper than coal. The operating case is carried by the
          <strong> avoided NZ ETS exposure</strong> on coal combustion, and the capital case by EECA co-funding. Reporting all
          three — energy, carbon and cost — keeps the verification honest about where the value actually comes from.
        </p>
        <Calc title="annual operating cost">
          Counterfactual coal:&nbsp; fuel {fmt(coalT)} t × $220 = ${fmt(coalCost)}<br />
          &nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;+ ETS {fmt(coalCO2)} t × $55 = ${fmt(etsCost)} → <strong>${fmt(coalSideCost)}</strong><br />
          Actual heat pump:&nbsp; {fmt(elecKWh)} kWh × $0.15 = <strong>${fmt(elecCost)}</strong><br />
          Net operating saving = ${fmt(coalSideCost)} − ${fmt(elecCost)} = <strong style={{ color: C.green }}>≈ ${fmt(netSaving)} / year</strong>
        </Calc>
        <ChartFrame title="Annual operating cost — coal (with ETS) vs heat pump" note="NZ$ per year. The emissions-trading cost on coal is what tips the operating economics; it also grows as the ETS price rises.">
          <ResponsiveContainer width="100%" height={230}>
            <BarChart data={costData} margin={{ top: 10, right: 16, left: 8, bottom: 0 }}>
              <CartesianGrid stroke={C.border} strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 12, fill: C.textSoft }} />
              <YAxis tick={{ fontSize: 11, fill: C.textSoft }} tickFormatter={(v) => "$" + (v / 1000) + "k"} />
              <Tooltip contentStyle={tipStyle} labelStyle={tipLabel} itemStyle={tipItem} cursor={{ fill: C.copperDim }} formatter={(v) => "$" + fmt(v)} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="fuel" stackId="c" name="Fuel / electricity" fill={C.blue} />
              <Bar dataKey="ets" stackId="c" name="NZ ETS exposure" fill={C.rose} radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </ChartFrame>

        {/* 8. Uncertainty */}
        <div style={{ marginTop: 44 }}>
          <SectionTitle kicker="8 · Uncertainty" color={C.violet}>How sure are we?</SectionTitle>
        </div>
        <p style={{ fontSize: 15, color: C.text, lineHeight: 1.75, marginBottom: 8 }}>
          The avoided-emissions figure is dominated by the counterfactual coal term, so its uncertainty is governed by three
          inputs: the heat meter, the measured boiler efficiency, and the coal emission factor. Combined in quadrature:
        </p>
        <Calc title="fractional savings uncertainty (95% level)">
          Heat meter ±2.5% · boiler η ±4% · coal EF ±2%<br />
          U<sub>coal&nbsp;term</sub> = √(2.5² + 4² + 2²) = <strong>±5.1%</strong> → ±51 t CO₂e<br />
          Electricity term (small): ±72 t × grid-EF ±15% = ±11 t<br />
          U<sub>avoided</sub> = √(51² + 11²) ≈ ±52 t → <strong style={{ color: C.violet }}>{fmt(avoidedCO2)} ± 52 t CO₂e (≈ ±5.6%)</strong>
        </Calc>
        <p style={{ fontSize: 14, color: C.textSoft, lineHeight: 1.7, marginBottom: 8 }}>
          Because the saving (~93%) dwarfs the ±5.6% uncertainty, the result is unambiguous — the project unquestionably
          reduces emissions, and we can state the magnitude tightly. The leverage point is the <strong>boiler efficiency</strong>:
          measuring it during the baseline (rather than assuming a nameplate value) is what keeps the dominant term credible.
        </p>

        {/* 9. NRAs */}
        <div style={{ marginTop: 40 }}>
          <SectionTitle kicker="9 · Watch-list" color={C.rose}>Non-routine adjustments</SectionTitle>
        </div>
        <p style={{ fontSize: 15, color: C.text, lineHeight: 1.7, marginBottom: 12 }}>
          The weather regression handles temperature automatically. These changes are <em>not</em> in the model and would
          require a manual adjustment to keep the counterfactual fair:
        </p>
        <div style={{ display: "grid", gap: 8, marginBottom: 8 }}>
          {[
            ["Process load change", "A new line or a production increase raises baseload heat. Re-segment the baseload term or sub-meter the process loop."],
            ["Building / area change", "An extension or wing closure shifts the heating slope. Adjust the model coefficients to the new envelope."],
            ["Operating-hours / schedule shift", "A move to extended hours or weekend operation lifts demand independently of weather."],
            ["Delivery-temperature change", "If the process demands hotter water, the heat-pump SPF falls — verify SPF each period, don't assume the design value."],
            ["Coal quality drift (baseline only)", "If baseline coal NCV varied between deliveries, the measured η already absorbs it — document the coal spec used."],
          ].map(([t, b], i) => (
            <div key={i} style={{ background: C.card, border: `1px solid ${C.border}`, borderLeft: `3px solid ${C.rose}`, borderRadius: 6, padding: "12px 16px" }}>
              <span style={{ fontSize: 13, fontWeight: 700, color: C.white }}>{t}.</span>{" "}
              <span style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.6 }}>{b}</span>
            </div>
          ))}
        </div>

        {/* 10. Assumptions */}
        <div style={{ marginTop: 40 }}>
          <SectionTitle kicker="10 · Inputs" color={C.textDim}>Assumptions &amp; data sources</SectionTitle>
        </div>
        <div style={{ border: `1px solid ${C.border}`, borderRadius: 8, overflow: "hidden", marginBottom: 8 }}>
          {[
            ["Weather", "Wellington (Kelburn) monthly mean temperature", "NIWA CliFlo", "HDD base 15 °C"],
            ["Useful heat", "Metered at distribution header, both periods", "Ultrasonic heat meter, ±2.5%", "Common variable"],
            ["Electricity", "Heat-pump dedicated revenue meter", "Half-hourly, ±0.5%", "Reporting period"],
            ["Boiler efficiency η", "0.75 — measured (heat out ÷ coal in)", "Baseline meter + coal records", "Not stipulated"],
            ["Heat-pump SPF", "3.20 — verified each reporting period", "Heat ÷ electricity", "Design 3.2"],
            ["Coal NCV", "22.0 GJ/t (sub-bituminous)", "Supplier spec / lab assay", "Document per delivery"],
            ["Coal emission factor", "0.091 t CO₂e/GJ", "MfE emission factors", "Use current year"],
            ["Grid electricity factor", "0.10 kg CO₂e/kWh (incl. losses)", "MfE emission factors", "Use current year"],
            ["NZ ETS price", "$55 / t CO₂e", "Market / project assumption", "Sensitivity tested"],
          ].map((row, i) => (
            <div key={i} style={{ display: "grid", gridTemplateColumns: "1.1fr 2fr 1.3fr 1fr", padding: "10px 16px", borderBottom: i < 8 ? `1px solid ${C.border}` : "none", background: i % 2 ? C.bg : C.card, alignItems: "center" }}>
              <div style={{ fontSize: 12, fontWeight: 700, color: C.text }}>{row[0]}</div>
              <div style={{ fontSize: 12, color: C.textSoft }}>{row[1]}</div>
              <div style={{ fontSize: 11, color: C.textDim }}>{row[2]}</div>
              <div style={{ fontSize: 11, color: C.amber, fontWeight: 600 }}>{row[3]}</div>
            </div>
          ))}
        </div>
        <p style={{ fontSize: 12, color: C.textDim, lineHeight: 1.65, fontStyle: "italic", marginBottom: 8 }}>
          All figures are illustrative for teaching. A live EECA submission must use the current Ministry for the Environment
          emission factors ("Measuring Emissions: A Guide for Organisations") for the relevant year, the actual coal assay,
          and the site's metered data. Emission factors and the ETS price change annually.
        </p>

        {/* footer cross-links */}
        <div style={{ marginTop: 40, paddingTop: 24, borderTop: `1px solid ${C.border}` }}>
          <div style={{ fontSize: 13, color: C.textSoft, lineHeight: 1.7, marginBottom: 14 }}>
            The skills behind this plan are taught in the course:
          </div>
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            {[
              ["Boundary", "Why the fuel switch forces a heat-plant boundary", "https://cfdesigns.vercel.app/#/boundary", C.rose],
              ["The Workbench", "Fit and validate the weather regression yourself", "https://cfdesigns.vercel.app/#/workbench", C.copper],
              ["Duration", "How much baseline a heating season needs", "https://cfdesigns.vercel.app/#/duration", C.amber],
            ].map(([t, d, href, col], i) => (
              <a key={i} href={href} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "none" }}>
                <div style={{ background: C.card, border: `1px solid ${C.border}`, borderTop: `3px solid ${col}`, borderRadius: 8, padding: "16px 18px", height: "100%" }}
                  onMouseEnter={(e) => (e.currentTarget.style.borderColor = col)}
                  onMouseLeave={(e) => (e.currentTarget.style.borderColor = C.border)}>
                  <div style={{ fontSize: 14, fontWeight: 700, color: C.white, marginBottom: 4 }}>{t} →</div>
                  <div style={{ fontSize: 12, color: C.textSoft, lineHeight: 1.5 }}>{d}</div>
                </div>
              </a>
            ))}
          </div>
        </div>

      </div>

      {/* footer */}
      <div style={{ borderTop: `1px solid ${C.border}`, padding: "32px", textAlign: "center" }}>
        <div style={{ fontSize: 11, color: C.textDim }}>
          © 2025 Steve Kromer · SKEE · Worked M&amp;V example · Based on <em>The Role of the M&amp;V Professional</em> (River Publishers, 2024)
        </div>
      </div>
    </div>
  );
}
