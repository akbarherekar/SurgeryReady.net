// ─── Clinical guidelines reference — CONTENT ONLY, NO JSX ───
// Schema matches docs/GUIDELINES_PAGE.md exactly so this file can later be
// lifted into src/data/guidelines.js for the main-site guidelines page.
// Content is summarized from the sources in docs/CLINICAL_SOURCES.md;
// always defer to the institution's own protocols and the surgical/
// anesthesia team's orders.

export const GUIDELINE_CATEGORIES = [
  { key: "all", label: "All" },
  { key: "anticoagulation", label: "Anticoagulation" },
  { key: "cardiac", label: "Cardiac Risk" },
  { key: "airway", label: "Airway" },
  { key: "medications", label: "Medications" },
  { key: "labs", label: "Labs & Transfusion" },
  { key: "fasting", label: "Fasting (NPO)" },
  { key: "anesthesia", label: "Anesthesia Protocols" },
];

export const GUIDELINES = [
  {
    id: "asra-anticoag-5th",
    category: "anticoagulation",
    title: "ASRA 5th Edition — Anticoagulation & Regional Anesthesia",
    source: "ASRA 5th Edition",
    updated: "2025",
    summary:
      "Hold windows for anticoagulants and antiplatelets before neuraxial and deep regional blocks. Timing varies by drug and renal function — the anesthesia team sets final timing.",
    keyPoints: [
      "Warfarin: hold 5 days; INR must normalize (< 1.5) before neuraxial block",
      "Apixaban / rivaroxaban / edoxaban: hold 72 hours before neuraxial",
      "Dabigatran: hold 72 hours (CrCl ≥ 80), up to 120 hours with renal impairment",
      "Prophylactic LMWH (e.g., enoxaparin 40 mg daily): hold 12 hours",
      "Therapeutic LMWH (e.g., enoxaparin 1 mg/kg BID): hold 24 hours",
      "IV unfractionated heparin: hold 4–6 hours and confirm normal coagulation",
      "Aspirin: generally continue for neuraxial; clopidogrel: hold 5–7 days, prasugrel 7–10 days, ticagrelor 5–7 days",
      "Bridging decisions (mechanical valves, recent VTE, high-risk AF) belong to the prescribing team",
    ],
    tags: ["neuraxial", "warfarin", "DOAC", "apixaban", "rivaroxaban", "dabigatran", "heparin", "LMWH", "clopidogrel", "aspirin", "hold"],
    urgencyNote:
      "Never instruct a patient to hold or resume an anticoagulant — confirm every hold window with the prescribing team and anesthesia. Document who gave the instruction.",
    link: null,
  },
  {
    id: "cardiac-rcri",
    category: "cardiac",
    title: "Revised Cardiac Risk Index (RCRI)",
    source: "Lee et al. / MDCalc",
    updated: "1999 (validated, in current use)",
    summary:
      "Six-factor bedside index estimating risk of major cardiac complications after noncardiac surgery. Used with DASI and biomarkers in the 2024 AHA/ACC pathway.",
    keyPoints: [
      "One point each: high-risk surgery (intraperitoneal, intrathoracic, or suprainguinal vascular); ischemic heart disease; history of heart failure; cerebrovascular disease; insulin-treated diabetes; creatinine > 2.0 mg/dL",
      "Approximate risk of major cardiac event: 0 factors ~0.4%, 1 factor ~1%, 2 factors ~7%, ≥ 3 factors ~11%",
      "RCRI ≥ 1, age ≥ 65, or known cardiovascular disease marks 'elevated risk' and triggers functional capacity assessment (DASI)",
      "Score is a screening tool — it informs, never replaces, clinical judgment",
    ],
    tags: ["RCRI", "cardiac risk", "risk calculator", "MACE", "preop assessment"],
    urgencyNote: null,
    link: "https://www.mdcalc.com/calc/1739/revised-cardiac-risk-index-pre-operative-risk",
  },
  {
    id: "cardiac-aha-acc-2024",
    category: "cardiac",
    title: "2024 AHA/ACC Perioperative Cardiovascular Management",
    source: "2024 AHA/ACC",
    updated: "2024",
    summary:
      "Stepwise algorithm for cardiovascular evaluation before noncardiac surgery: urgency, clinical risk, functional capacity, then biomarkers and testing only when results change management.",
    keyPoints: [
      "Step 1: emergency surgery proceeds with clinical risk mitigation — no delay for testing",
      "Estimate risk with a validated tool (RCRI, NSQIP MICA/SRC)",
      "Functional capacity: DASI score preferred over subjective METs estimates; poor capacity (< 4 METs) plus elevated risk prompts further evaluation",
      "NT-proBNP / BNP before surgery in elevated-risk patients with poor or unknown functional capacity",
      "Stress testing / echo only when abnormal results would change management",
      "Continue beta-blockers in chronic users; do not start high-dose beta-blockade on the day of surgery",
      "SGLT2 inhibitors: hold 3–4 days before surgery (euglycemic DKA risk)",
    ],
    tags: ["AHA", "ACC", "cardiac", "DASI", "METs", "BNP", "NT-proBNP", "stress test", "beta-blocker"],
    urgencyNote: null,
    link: "https://www.ahajournals.org/doi/10.1161/CIR.0000000000001285",
  },
  {
    id: "glp1-periop",
    category: "medications",
    title: "GLP-1 Receptor Agonists — Perioperative Management",
    source: "Multi-society guidance (AGA/ASA et al.)",
    updated: "2024",
    summary:
      "Delayed gastric emptying on GLP-1 RAs (semaglutide, liraglutide, tirzepatide) raises aspiration risk. Hold timing or a modified day-before diet depends on dosing schedule and institutional policy.",
    keyPoints: [
      "ASA 2023 guidance: hold daily agents on the day of surgery; hold weekly agents one full week before",
      "2024 multi-society update: continuation may be reasonable with a 24-hour clear-liquid diet the day before surgery and individualized risk assessment",
      "Escalation phase, higher doses, and GI symptoms (nausea, early satiety) increase retained-gastric-content risk",
      "Point-of-care gastric ultrasound can assess gastric contents when status is unclear",
      "Patients on GLP-1 RAs for diabetes need a plan for glycemic control during any hold",
      "Confirm the exact plan with the anesthesia team — policies differ by institution",
    ],
    tags: ["GLP-1", "semaglutide", "tirzepatide", "liraglutide", "Ozempic", "Wegovy", "Mounjaro", "aspiration", "gastric emptying", "hold"],
    urgencyNote:
      "Verify the institution's current GLP-1 policy for every case — guidance changed between 2023 and 2024 and practices differ.",
    link: null,
  },
  {
    id: "sglt2i-periop",
    category: "medications",
    title: "SGLT2 Inhibitors — Perioperative Hold",
    source: "2024 AHA/ACC; FDA labeling",
    updated: "2024",
    summary:
      "SGLT2 inhibitors (empagliflozin, dapagliflozin, canagliflozin, ertugliflozin) cause euglycemic diabetic ketoacidosis in fasting surgical patients. Hold 3–4 days preoperatively.",
    keyPoints: [
      "Hold empagliflozin, dapagliflozin, canagliflozin 3 days before surgery; ertugliflozin 4 days",
      "Euglycemic DKA can present with NORMAL blood glucose — check ketones and anion gap, not just glucose",
      "Day-of-surgery urine or serum ketone check if the hold is in doubt",
      "Unexplained acidosis, nausea, or malaise postoperatively in an SGLT2i user is DKA until proven otherwise",
      "Coordinate alternative glycemic coverage during the hold with the prescribing team",
    ],
    tags: ["SGLT2", "empagliflozin", "dapagliflozin", "canagliflozin", "Jardiance", "Farxiga", "euglycemic DKA", "ketones", "hold"],
    urgencyNote:
      "If an SGLT2 inhibitor was NOT held on schedule, flag the case to the anesthesia team — day-of ketone testing is required.",
    link: null,
  },
  {
    id: "buprenorphine-periop",
    category: "medications",
    title: "Buprenorphine — Continue Perioperatively",
    source: "Multi-society consensus (ASRA/ASAM et al.)",
    updated: "2021",
    summary:
      "Buprenorphine (Suboxone, Subutex, Sublocade) should generally be CONTINUED through the perioperative period. Routine discontinuation increases relapse risk without improving analgesia.",
    keyPoints: [
      "Do not routinely hold buprenorphine before surgery — current evidence supports continuation",
      "Multimodal analgesia (regional blocks, NSAIDs, acetaminophen, ketamine) is the backbone of pain control",
      "High-affinity full agonists (fentanyl, hydromorphone) can still provide analgesia on top of buprenorphine at adequate doses",
      "For major surgery with expected severe pain, involve the pain service early — dose adjustment, not cessation, is the modern approach",
      "Never stop medication for opioid use disorder without the prescriber — relapse and overdose risk is substantial",
    ],
    tags: ["buprenorphine", "Suboxone", "MOUD", "opioid use disorder", "pain management", "continue"],
    urgencyNote:
      "Do NOT advise patients to stop buprenorphine. Route any perioperative plan through the prescriber and the anesthesia/pain team.",
    link: null,
  },
  {
    id: "asa-npo-2023",
    category: "fasting",
    title: "ASA Preoperative Fasting Guidelines",
    source: "ASA",
    updated: "2023",
    summary:
      "Minimum fasting windows for elective procedures: clear liquids 2 hours, light meal 6 hours, fatty meal 8 hours. Prolonged fasting is discouraged — clear carbohydrate drinks up to 2 hours are encouraged in ERAS pathways.",
    keyPoints: [
      "Clear liquids (water, pulp-free juice, black coffee, carbohydrate drinks): stop 2 hours before anesthesia",
      "Light meal or nonhuman milk: 6 hours; fried/fatty meal: 8 hours",
      "Breast milk: 4 hours; infant formula: 6 hours",
      "Chewing gum and hard candy count — nothing by mouth inside the window",
      "'Nothing after midnight' for liquids is outdated — prolonged clear-liquid fasting worsens outcomes",
      "GLP-1 RA users and patients with gastroparesis may need longer, individualized windows",
    ],
    tags: ["NPO", "fasting", "clear liquids", "aspiration", "carbohydrate drink"],
    urgencyNote: null,
    link: null,
  },
  {
    id: "eras-carb-loading",
    category: "fasting",
    title: "ERAS Carbohydrate Loading Protocol",
    source: "ERAS Society",
    updated: "Current ERAS pathways",
    summary:
      "Complex-carbohydrate drinks the evening before (800 mL) and 2–3 hours before surgery (400 mL) reduce insulin resistance, nausea, catabolism, and length of stay.",
    keyPoints: [
      "Evening before: 800 mL clear carbohydrate beverage (commercial preop drink, or clear juice/sports drink per protocol)",
      "Day of surgery: 400 mL clear carbohydrate drink finished 2–3 hours before anesthesia",
      "Clear liquid only — no pulp, dairy, or protein in the window",
      "Diabetic patients: individualize per institutional ERAS protocol — many pathways modify or omit the carb load",
      "Patients practicing time-restricted eating should stop it 3 days before surgery and switch to this protocol",
    ],
    tags: ["ERAS", "carbohydrate loading", "preop drink", "insulin resistance", "enhanced recovery"],
    urgencyNote: null,
    link: null,
  },
  {
    id: "preop-labs-transfusion",
    category: "labs",
    title: "Preoperative Testing & Transfusion Thresholds",
    source: "ASA Choosing Wisely; AABB",
    updated: "2023",
    summary:
      "Test selectively — routine panels for low-risk surgery add no value. Restrictive transfusion (Hb 7–8 g/dL) is the default; preoperative anemia deserves workup, not reflex transfusion.",
    keyPoints: [
      "No routine labs for low-risk procedures in healthy patients — test when history or exam indicates",
      "CBC when significant blood loss is expected or anemia is suspected; metabolic panel for renal/endocrine disease or relevant medications",
      "HbA1c in diabetics without a recent value; type & screen per procedural blood-loss risk",
      "Restrictive transfusion threshold: Hb 7 g/dL (7.5–8 g/dL for cardiac surgery or symptomatic cardiovascular disease)",
      "Preoperative anemia: diagnose and treat the cause (iron studies first) — IV iron needs 4–6 weeks for full effect, so screen early",
      "SurgeryReady's algorithm tiers anemia action by hemoglobin; target ≥ 13 g/dL before major blood-loss surgery",
    ],
    tags: ["labs", "preop testing", "transfusion", "hemoglobin", "anemia", "iron", "type and screen"],
    urgencyNote: null,
    link: null,
  },
  {
    id: "asa-difficult-airway",
    category: "airway",
    title: "ASA Difficult Airway Algorithm",
    source: "ASA",
    updated: "2022",
    summary:
      "Framework for anticipating and managing the difficult airway: structured assessment, awake intubation criteria, limited attempts, and early progression to rescue strategies.",
    keyPoints: [
      "Preop airway assessment: Mallampati, mouth opening, thyromental distance, neck mobility and circumference, prior difficult airway history",
      "Document prior difficult intubation prominently — it is among the strongest predictors",
      "Awake intubation is indicated when difficult ventilation AND difficult intubation are both anticipated",
      "Limit attempts (repeated laryngoscopy worsens outcomes); have rescue devices and a declared plan before induction",
      "OSA patients: CPAP device and settings should come with the patient on the day of surgery",
      "Coach-relevant items: flag prior difficult airway, loose teeth/dental work, severe OSA, and limited neck mobility in the record",
    ],
    tags: ["airway", "difficult airway", "Mallampati", "intubation", "OSA", "CPAP"],
    urgencyNote: null,
    link: null,
  },
  {
    id: "ponv-consensus",
    category: "anesthesia",
    title: "PONV Prophylaxis — Fourth Consensus Guidelines",
    source: "Gan et al., Anesth Analg",
    updated: "2020",
    summary:
      "Risk-stratified prevention of postoperative nausea and vomiting: count Apfel risk factors and use multimodal prophylaxis liberally — PONV drives unplanned admissions and poor experience.",
    keyPoints: [
      "Apfel risk factors: female sex, nonsmoker, history of PONV or motion sickness, expected postoperative opioids",
      "1–2 risk factors: at least two prophylactic agents; ≥ 3 factors: 3–4 agents from different classes",
      "Common agents: ondansetron, dexamethasone, droperidol/haloperidol, scopolamine patch, aprepitant",
      "Opioid-sparing multimodal analgesia and regional techniques reduce baseline risk",
      "History of severe PONV is worth flagging in the coach record so the anesthesia team sees it early",
    ],
    tags: ["PONV", "nausea", "Apfel", "ondansetron", "prophylaxis"],
    urgencyNote: null,
    link: "https://pubmed.ncbi.nlm.nih.gov/32467512/",
  },
  {
    id: "smoking-alcohol-periop",
    category: "medications",
    title: "Smoking & Alcohol — Perioperative Optimization",
    source: "ASA / ERAS; PAWSS",
    updated: "Current practice",
    summary:
      "Cessation timelines with real physiologic payoffs: carbon monoxide clears in 24–48 hours, wound-healing benefit builds over 4–8 weeks. Heavy alcohol use needs withdrawal-risk screening before elective surgery.",
    keyPoints: [
      "Smoking: 4–8 weeks of cessation gives the full wound-healing and pulmonary benefit; even 24–48 hours improves tissue oxygenation",
      "Offer nicotine replacement / varenicline pathways through the prescribing team — unaided quitting has low success",
      "Alcohol: ≥ 4 weeks of abstinence before surgery reduces infection and bleeding complications",
      "Screen heavy users for withdrawal risk (PAWSS); dependent patients must never stop abruptly without medical supervision",
      "Withdrawal typically starts 6–24 hours after the last drink — inpatient CIWA-Ar protocols must be anticipated, not improvised",
    ],
    tags: ["smoking", "cessation", "alcohol", "withdrawal", "PAWSS", "CIWA", "nicotine replacement"],
    urgencyNote: null,
    link: null,
  },
];
