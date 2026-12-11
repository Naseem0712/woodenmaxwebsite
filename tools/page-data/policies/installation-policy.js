module.exports.pageConfig = {
  slug: 'installation-policy',
  silo: 'policies',
  out:  'policies/installation-policy.html',
  canonical: '/policies/installation-policy',
  title: 'WoodenMax Installation Policy 2026 | Scope, Site-Readiness, Handover',
  description: 'Complete installation policy for every WoodenMax order — what we install, what site readiness we need from you, dust-controlled protocol, civil-work scope, quality-checked handover and 2-year workmanship warranty.',
  ogImage: 'https://woodenmax.in/images/woodenmax-logo.webp',
  schemaType: 'Article',
  breadcrumb: [
    { label: 'Home',     href: '/' },
    { label: 'Policies', href: '/policies/' },
    { label: 'Installation Policy' }
  ],
  h1: 'Installation Policy — your install-day playbook',
  hero: {
    sub: 'This is the contract between you, your site, and our installation crew. Read once and your install will be smooth, clean and quality-checked.',
    points: [
      'Trained <strong>in-house crews</strong> — no outsourcing of installation in our 6 base cities',
      '<strong>Dust-sheeting + vacuum cleanup</strong> as standard, on every project',
      '<strong>Hindi-speaking site supervisor</strong> on every job, English on B2B sites',
      '<strong>Snag list at handover</strong> — every snag closed within 7 days'
    ]
  },
  sections: [
    {
      heading: '1. Scope — what is included in installation',
      list: [
        'Loading, transport &amp; unloading at site (as per <a href="../policies/gst-transport-policy">freight policy</a>)',
        'Removal of old windows / doors / partitions (where in scope on PO)',
        'Fitting of new frames into prepared openings — including <strong>fasteners, packers, levelling shims</strong>',
        'Sealing with <strong>structural-grade silicone</strong> (Dow / GE / Wacker brand) — both sides',
        'EPDM gasket fitting, glass glazing, hardware mounting &amp; calibration',
        'Final cleaning of glass, profile and immediate floor area',
        'Snag walk-through with the customer / site supervisor + signed handover form'
      ]
    },
    {
      heading: '2. Out-of-scope — what we don\'t do (and won\'t bill you for)',
      table: {
        head: ['Item', 'Why it\'s out of scope', 'Who handles it'],
        rows: [
          ['<strong>Chiselling, plastering, painting</strong> around the new opening', 'Requires masonry &amp; painter trade — not aluminium-fabrication', 'Your civil contractor'],
          ['Removal &amp; relaying of <strong>flooring, false ceiling, dado tiles</strong>', 'Wet trades, different scope', 'Your interior contractor'],
          ['<strong>Electrical conduit relocation</strong> if it clashes with new opening', 'Licensed electrician work', 'Your electrician'],
          ['Curtain-rod / blind / pelmet installation', 'Furnishing scope', 'Your interior contractor'],
          ['Heavy <strong>lifting equipment</strong> (cranes, scaffolding) beyond G+2', 'Site-specific rental', 'Your project manager — we coordinate but invoice at actuals']
        ]
      },
      callout: {
        tone: 'info',
        title: 'We can do these too — separately quoted',
        body: 'If you want a single-vendor experience, we offer civil &amp; finishing as a <strong>separate B2B SoW</strong> via our partner contractors. Ask your account manager for a "Turnkey opening" package.'
      }
    },
    {
      heading: '3. Site-readiness checklist — what we need from you',
      cards: [
        { icon: 'A', title: 'Civil openings ready', body: 'Opening size matches the shop-drawing (signed at order). Inside of opening plastered. Sill levelled.' },
        { icon: 'B', title: 'Power &amp; water',   body: '15 A point near each opening for our cordless tools + a tap for cleanup. Single-phase 230 V.' },
        { icon: 'C', title: 'Clear access',         body: 'A 6-foot clear path from the lift / staircase to each opening, clear of furniture, tiles and tools.' },
        { icon: 'D', title: 'Lift / hoist clearance', body: 'Our largest packed crate is 3.1 m long × 0.9 m wide. Confirm lift dimensions or arrange a hoist for high floors.' },
        { icon: 'E', title: 'Site supervisor',       body: 'A single point of contact at site — your contractor, your relative, or yourself — empowered to approve minor field decisions.' },
        { icon: 'F', title: 'Storage space',         body: 'A 4×4 m secure space to store profiles &amp; glass overnight for multi-day installs.' }
      ]
    },
    {
      heading: '4. Install-day protocol — what you can expect',
      body:
        '<p>Our crew arrives between <strong>9:00 and 9:30 AM</strong> with their day plan, tools, dust sheets and personal protective gear. The morning starts with a 10-minute opening review — measuring every opening one final time against the shop drawing.</p>' +
        '<p><strong>Dust-sheeting</strong> goes up around each opening before any cutting tool is switched on. We use 0.15 mm polythene with magnetic dust skirts on the floor. Old frames (if removed) are bagged and stacked for end-of-day disposal.</p>' +
        '<p>Installation proceeds opening by opening. After every opening is complete, the crew does an interim wipe-down so dust doesn\'t accumulate across the rest of the home.</p>' +
        '<p>End of day, the crew <strong>vacuums (not sweeps)</strong> the work zone with HEPA vacuums. Sheeting comes down only after vacuuming. We leave the site visibly clean enough to walk barefoot.</p>'
    },
    {
      heading: '5. Quality checks — what we verify before handover',
      list: [
        'Every <strong>shutter operation</strong> tested 10 times for smooth slide / swing',
        '<strong>Hardware</strong> — handles, locks, espagnolette — engaged from open, half and full positions',
        '<strong>Plumb, level &amp; square</strong> — laser-line verified, &le; 2 mm deviation per metre',
        '<strong>Water-hose test</strong> on at least one window per project to confirm gasket seal',
        '<strong>Photograph</strong> every opening from inside + outside and upload to our service CRM as your warranty record'
      ]
    },
    {
      heading: '6. Snag list &amp; handover',
      body:
        '<p>At end of installation, the site supervisor walks every opening with the customer or representative. Anything that doesn\'t meet our quality criteria — or the customer\'s reasonable expectation — goes on a <strong>signed snag list</strong>.</p>' +
        '<p>Each snag has a target close date. Minor snags (handle re-alignment, gasket trim) close <strong>same day</strong>. Bigger snags (glass replacement, profile re-pack) close within <strong>7 working days</strong>. The handover form is signed only after every snag closes.</p>' +
        '<p>Workmanship warranty of <strong>2 years</strong> applies from the quality-checked handover date — see the <a href="../policies/warranty-policy">warranty policy</a> for scope.</p>'
    },
    {
      heading: '7. Re-visit policy &amp; chargeable items',
      table: {
        head: ['Reason for re-visit', 'Cost'],
        rows: [
          ['Anything covered in the 2-year workmanship warranty',     '<strong>At no charge</strong>'],
          ['Customer-requested re-positioning of finished window',    '₹ 1,500 per opening + transport at actuals'],
          ['Customer-requested colour / hardware swap post-install',  'Quoted per case'],
          ['Re-visit because civil work was not ready on first visit', '₹ 3,000 trip fee + per-day crew idle of ₹ 4,500 per technician']
        ]
      }
    }
  ],
  faqs: [
    { q: 'How many days does installation take?',
      a: 'A typical 3 BHK with 12–14 openings is done in <strong>2 working days</strong>. A G+1 villa with 25–30 openings takes 4–5 days. A G+2 villa elevation with structural glazing takes 8–12 days. Your shop drawing &amp; PO will state the committed install duration.' },
    { q: 'Do you work on Sundays / public holidays?',
      a: 'Yes, on request, for a flat ₹3,000 per day "holiday-shift surcharge" per crew. Many of our high-rise installations happen on Sundays because the lifts are freer.' },
    { q: 'Will my house get dusty?',
      a: 'Very minimally. Dust-sheeting + HEPA vacuums + opening-by-opening cleanup is standard on every job. If you have a particularly sensitive area (paintings, electronics), tell us in advance and we will tape extra polythene around it.' },
    { q: 'My building society needs an MoU / NOC from your side. Will you provide?',
      a: 'Yes. We routinely provide labour-licence proofs, workmen-compensation insurance copy, ESI/PF compliance certificate and a standard installation indemnity. Send the society\'s checklist to your account manager 3 working days before install.' },
    { q: 'Can I be present during installation?',
      a: 'Absolutely encouraged. Many customers schedule their first day of installation for the morning and check progress at lunch. The site supervisor will give you a real-time WhatsApp update otherwise.' },
    { q: 'What if the opening size is wrong on site?',
      a: 'Our shop drawings are signed off pre-production, so this is rare. If a site condition has changed (e.g., last-minute civil rework), we either re-cut the frame on site (small change) or take it back to the factory for re-fab (1–4 days). We do not bill you for our error; we do bill for the chargeable re-visit if the site changed without notice.' }
  ],
  internalLinks: [
    { href: '/policies/warranty-policy',          title: 'Warranty policy',                desc: '10-yr profile, 5-yr hardware' },
    { href: '/policies/gst-transport-policy',     title: 'GST &amp; transport',            desc: 'How freight is charged' },
    { href: '/policies/cancellation-refund-policy', title: 'Cancellation &amp; refund',    desc: 'When you can cancel' },
    { href: '/about/manufacturing-process',       title: 'How we manufacture',             desc: 'Pre-installation build steps' }
  ]
};
