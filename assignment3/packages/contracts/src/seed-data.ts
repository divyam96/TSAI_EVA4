import {
  BookmarkEntry,
  BrowsingEvent,
  KnowledgeCard,
  LatentWisdomTheme,
  PrivacySettings,
  Project,
  ProjectCatchUpBrief,
  ProjectMember,
  Task,
  Theme,
  UnderstandingTab,
  UserProfile,
  WisdomTraceSnapshot,
} from "./domain.js";

export interface SeedDatabase {
  users: UserProfile[];
  themes: Theme[];
  projects: Project[];
  members: ProjectMember[];
  tasks: Task[];
  events: BrowsingEvent[];
  bookmarks: BookmarkEntry[];
  knowledgeCards: Record<string, KnowledgeCard>;
  understandingTabs: Record<string, UnderstandingTab>; // `${userId}::${projectId}`
  catchUpBriefs: Record<string, ProjectCatchUpBrief>;
  wisdomTraces: Record<string, WisdomTraceSnapshot>; // `${userId}::${projectId}`
  userThemesByUser: Record<string, LatentWisdomTheme[]>;
  privacyByUser: Record<string, PrivacySettings>;
}

export function createInitialSeedDatabase(): SeedDatabase {
  const users: UserProfile[] = [
    {
      id: "user-aarav",
      email: "aarav@hive.demo",
      displayName: "Aarav Mehta",
      avatarInitials: "AM",
      tagline: "Homeowner & Project Admin · Planning Rooftop Solar & Low-Waste Living",
    },
    {
      id: "user-priya",
      email: "priya@hive.demo",
      displayName: "Priya Nair",
      avatarInitials: "PN",
      tagline: "Electrical Engineer Cousin · Comparing Batteries & Monsoon Output",
    },
    {
      id: "user-rohan",
      email: "rohan@hive.demo",
      displayName: "Rohan Kulkarni",
      avatarInitials: "RK",
      tagline: "Neighbor Joining Late · Checking City Subsidies & Catching Up",
    },
    {
      id: "user-meera",
      email: "meera@open.demo",
      displayName: "Meera Joshi",
      avatarInitials: "MJ",
      tagline: "Community Reader · Exploring the Public Balcony Gardening Guide",
    },
  ];

  const themes: Theme[] = [
    {
      id: "theme-home-energy",
      ownerId: "user-aarav",
      name: "Sustainable Home Upgrades",
      createdAt: "2026-12-10T09:00:00.000Z",
    },
    {
      id: "theme-kitchen-garden",
      ownerId: "user-aarav",
      name: "Slow Food & Urban Growing",
      createdAt: "2026-12-11T10:00:00.000Z",
    },
  ];

  const projects: Project[] = [
    {
      id: "proj-family-solar",
      themeId: "theme-home-energy",
      name: "Family Rooftop Solar & Battery Plan",
      slug: "family-rooftop-solar-battery-plan",
      goal: "Choose a reliable 5 kW rooftop solar + backup battery setup that pays back within 5 years and handles monsoon power cuts.",
      visibility: "private_group",
      createdBy: "user-aarav",
      memberCount: 3,
      lastRefreshedAt: "2026-12-24T10:15:00.000Z",
      createdAt: "2026-12-10T09:15:00.000Z",
    },
    {
      id: "proj-personal-sourdough",
      themeId: "theme-kitchen-garden",
      name: "Weekend Sourdough & Zero-Waste Kitchen",
      slug: "weekend-sourdough-zero-waste-kitchen",
      goal: "Bake consistent country sourdough at warm room temperatures and reuse every kitchen scrap.",
      visibility: "personal",
      createdBy: "user-aarav",
      memberCount: 1,
      lastRefreshedAt: "2026-12-23T18:30:00.000Z",
      createdAt: "2026-12-12T08:00:00.000Z",
    },
    {
      id: "proj-public-gardening",
      themeId: "theme-kitchen-garden",
      name: "Beginner Urban Balcony Gardening Guide",
      slug: "beginner-urban-balcony-gardening-guide",
      goal: "Share practical, pesticide-free container gardening tips for sunny apartment balconies.",
      visibility: "public",
      createdBy: "user-aarav",
      memberCount: 2,
      lastRefreshedAt: "2026-12-24T08:00:00.000Z",
      createdAt: "2026-12-11T11:00:00.000Z",
    },
  ];

  const members: ProjectMember[] = [
    {
      id: "mem-1",
      projectId: "proj-family-solar",
      userId: "user-aarav",
      email: "aarav@hive.demo",
      displayName: "Aarav Mehta",
      avatarInitials: "AM",
      role: "admin",
      invitedAt: "2026-12-10T09:15:00.000Z",
    },
    {
      id: "mem-2",
      projectId: "proj-family-solar",
      userId: "user-priya",
      email: "priya@hive.demo",
      displayName: "Priya Nair",
      avatarInitials: "PN",
      role: "member",
      invitedAt: "2026-12-10T11:00:00.000Z",
    },
    {
      id: "mem-3",
      projectId: "proj-family-solar",
      userId: "user-rohan",
      email: "rohan@hive.demo",
      displayName: "Rohan Kulkarni",
      avatarInitials: "RK",
      role: "member",
      invitedAt: "2026-12-20T14:00:00.000Z",
    },
    {
      id: "mem-4",
      projectId: "proj-personal-sourdough",
      userId: "user-aarav",
      email: "aarav@hive.demo",
      displayName: "Aarav Mehta",
      avatarInitials: "AM",
      role: "admin",
      invitedAt: "2026-12-12T08:00:00.000Z",
    },
    {
      id: "mem-5",
      projectId: "proj-public-gardening",
      userId: "user-aarav",
      email: "aarav@hive.demo",
      displayName: "Aarav Mehta",
      avatarInitials: "AM",
      role: "admin",
      invitedAt: "2026-12-11T11:00:00.000Z",
    },
    {
      id: "mem-6",
      projectId: "proj-public-gardening",
      userId: "user-priya",
      email: "priya@hive.demo",
      displayName: "Priya Nair",
      avatarInitials: "PN",
      role: "member",
      invitedAt: "2026-12-12T09:00:00.000Z",
    },
  ];

  const tasks: Task[] = [
    {
      id: "task-panels",
      projectId: "proj-family-solar",
      name: "Panel Sizing & Payback",
      createdAt: "2026-12-10T09:30:00.000Z",
    },
    {
      id: "task-battery",
      projectId: "proj-family-solar",
      name: "Battery & Monsoon Backup",
      createdAt: "2026-12-11T09:30:00.000Z",
    },
    {
      id: "task-subsidy",
      projectId: "proj-family-solar",
      name: "City Net-Metering & Subsidies",
      createdAt: "2026-12-12T09:30:00.000Z",
    },
    {
      id: "task-soil",
      projectId: "proj-public-gardening",
      name: "Compost & Soil Health",
      createdAt: "2026-12-12T10:00:00.000Z",
    },
  ];

  // Everyday, easy-to-understand foraging events WITH Local Wisdom packets (Three Winds!)
  const events: BrowsingEvent[] = [
    {
      id: "evt-pub-1",
      userId: "user-aarav",
      domain: "gardenersworld.com",
      url: "https://www.gardenersworld.com/how-to/grow-plants/balcony-composting-guide",
      title: "Odor-Free Kitchen Scrap Composting on Small Balconies",
      startedAt: "2026-12-14T07:30:00.000Z",
      endedAt: "2026-12-14T07:35:30.000Z",
      dwellMs: 330000,
      highlights: ["Layering dry coco-peat 2:1 over wet vegetable peels prevents odor and breeds healthy microbes."],
      prunedExcerpt: "Small terracotta composters turn daily kitchen peels into rich balcony potting mix in 45 days.",
      readingDepth: "deep",
      discoveryOrigin: "search_query",
      searchQuery: "balcony composting without smell",
      sessionIntentCluster: "Balcony Soil & Composting",
      localWisdom: {
        takeaway: "A 2:1 dry coco-peat to wet kitchen peel ratio turns daily food scraps into rich potting mix in 45 days with zero smell.",
        honeyRelation: "Anchors the Public Balcony Gardening hive's pesticide-free soil foundation.",
        trailThread: "Connects kitchen waste reduction directly to healthier balcony herbs.",
        objectiveAlignment: "strong",
        emergentThemeHint: "Building a self-reliant, low-waste home",
      },
      aiTrailSummary: "Deep-read odor-free terracotta composting ratios for apartment balconies (5m 30s).",
    },
    {
      id: "evt-a1",
      userId: "user-aarav",
      domain: "energysage.com",
      url: "https://www.energysage.com/solar/how-many-watts-does-a-house-use",
      title: "Estimating Daily Household kWh Before Sizing Solar Panels",
      startedAt: "2026-12-18T09:00:00.000Z",
      endedAt: "2026-12-18T09:03:00.000Z",
      dwellMs: 180000,
      highlights: ["Check 12 months of electricity bills so summer AC spikes aren't underestimated."],
      prunedExcerpt: "A typical 3-bedroom home uses 18–22 kWh per day, peaking during summer afternoons.",
      readingDepth: "deep",
      discoveryOrigin: "search_query",
      searchQuery: "how to size 5kw home solar from electricity bill",
      sessionIntentCluster: "5 kW Solar Sizing & Payback",
      localWisdom: {
        takeaway: "Average all 12 monthly utility bills (~20 kWh/day) rather than winter bills so summer cooling loads are covered.",
        honeyRelation: "Sets the baseline 20 kWh/day demand figure for the Family Solar hive.",
        trailThread: "Opened the solar sizing investigation from raw bill math.",
        objectiveAlignment: "strong",
        emergentThemeHint: null,
      },
      aiTrailSummary: "Calculated 20 kWh/day household baseline across 12 months of utility bills (3m 00s).",
    },
    {
      id: "evt-a2",
      userId: "user-aarav",
      domain: "nrel.gov",
      url: "https://pvwatts.nrel.gov/rooftop-tilt-guide",
      title: "South-Facing Roof Tilt & Shade Impact on Rooftop Solar",
      startedAt: "2026-12-18T09:03:15.000Z",
      endedAt: "2026-12-18T09:05:15.000Z",
      dwellMs: 120000,
      highlights: ["Even 10% chimney shade on a string inverter can drop panel string output by 35%."],
      prunedExcerpt: "Micro-inverters or optimizers isolate shaded panels so one shadow does not drag down the roof.",
      readingDepth: "moderate",
      discoveryOrigin: "click_link",
      sessionIntentCluster: "5 kW Solar Sizing & Payback",
      localWisdom: {
        takeaway: "A water-tank shadow on one panel can cut a standard string by 35% unless we use optimizers or split strings.",
        honeyRelation: "Flags roof water-tank shading as an installation check for our 5 kW goal.",
        trailThread: "Moved from daily kWh demand to physical roof layout constraints.",
        objectiveAlignment: "strong",
        emergentThemeHint: null,
      },
      aiTrailSummary: "Noted that partial water-tank shade requires string splitting or optimizers (2m 00s).",
    },
    {
      id: "evt-a3",
      userId: "user-aarav",
      domain: "cleantechnica.com",
      url: "https://cleantechnica.com/2026/rooftop-solar-5kw-cost-payback-guide",
      title: "Complete 5 kW Rooftop Solar Cost, Net-Metering & Payback Breakdown",
      startedAt: "2026-12-18T09:06:00.000Z",
      endedAt: "2026-12-18T09:11:30.000Z",
      dwellMs: 330000,
      highlights: [
        "A 5 kW mono-PERC rooftop system generates ~20–22 kWh/day in clear sun and pays back in ~4.0 years with net-metering.",
        "Hybrid inverters let you add a lithium iron phosphate (LFP) battery without replacing wiring.",
      ],
      prunedExcerpt:
        "5 kW rooftop systems paired with a hybrid inverter cover 90% of daytime household loads and reach ~4-year payback under sunny annual averages.",
      readingDepth: "deep",
      sectionSummary: { deepReadSections: 4, skimmedSections: 2, skippedSections: 2, prunedRatio: 0.67 },
      clickSourceEventId: "evt-a2",
      discoveryOrigin: "click_link",
      sessionIntentCluster: "5 kW Solar Sizing & Payback",
      localWisdom: {
        takeaway: "A 5 kW mono-PERC system with a hybrid inverter generates ~20–22 kWh/day in clear weather and estimates a ~4.0-year payback.",
        honeyRelation: "Directly answers our 5 kW sizing & <5-year payback goal (though assumes sunny averages before monsoon drops).",
        trailThread: "Crystallized bill math + roof tilt into a concrete 5 kW hybrid-inverter plan.",
        objectiveAlignment: "strong",
        emergentThemeHint: "Building a self-reliant, low-waste home",
      },
      aiTrailSummary: "Anchor deep read (5m 30s): 5 kW hybrid solar payback & daily kWh breakdown.",
    },
    {
      id: "evt-a4",
      userId: "user-aarav",
      domain: "wirecutter.nytimes.com",
      url: "https://www.nytimes.com/wirecutter/reviews/home-battery-lfp-vs-lead-acid",
      title: "Why LFP Home Batteries Outlast Tabular Lead-Acid for Solar Backup",
      startedAt: "2026-12-18T09:12:00.000Z",
      endedAt: "2026-12-18T09:14:30.000Z",
      dwellMs: 150000,
      highlights: ["LFP batteries deliver 4,000+ cycles at 80% depth-of-discharge with zero acid fumes."],
      prunedExcerpt: "Lithium iron phosphate (LFP) batteries cost more upfront but last 10+ years.",
      readingDepth: "deep",
      clickSourceEventId: "evt-a3",
      discoveryOrigin: "click_link",
      sessionIntentCluster: "5 kW Solar Sizing & Payback",
      localWisdom: {
        takeaway: "LFP batteries last 10+ years (4,000+ cycles) and need no maintenance, beating lead-acid over a 5-year horizon.",
        honeyRelation: "Supports choosing a 5 kWh LFP battery for outage backup in the Family Solar hive.",
        trailThread: "Followed hybrid-inverter note directly into battery chemistry comparison.",
        objectiveAlignment: "strong",
        emergentThemeHint: "Building a self-reliant, low-waste home",
      },
      aiTrailSummary: "Compared LFP (4,000+ cycles, 10 yrs) vs lead-acid backup longevity (2m 30s).",
    },
    {
      id: "evt-a5",
      userId: "user-aarav",
      domain: "IEEE-home-safety.org",
      url: "https://ieee-home-safety.org/dc-surge-protection-rooftop-solar",
      title: "Lightning & Surge Protection Checklist for Rooftop Panels",
      startedAt: "2026-12-18T09:15:00.000Z",
      endedAt: "2026-12-18T09:16:30.000Z",
      dwellMs: 90000,
      highlights: [],
      prunedExcerpt: "Dedicated DC earthing pits protect hybrid inverters during monsoon thunderstorms.",
      readingDepth: "skimmed",
      sessionIntentCluster: "5 kW Solar Sizing & Payback",
      localWisdom: {
        takeaway: "Insist on separate AC and DC surge arresters plus dedicated earthing during installation.",
        honeyRelation: "Adds a practical safety line-item before signing any installer quote.",
        trailThread: "Quick safety check after battery comparison.",
        objectiveAlignment: "moderate",
        emergentThemeHint: null,
      },
      aiTrailSummary: "Skimmed DC earthing and lightning surge checklist for rooftop inverters (1m 30s).",
    },
    // Unbookmarked Sunday detour! (Fuels Latent Wisdom Theme decoding without ever being bookmarked!)
    {
      id: "evt-a6-rainwater-detour",
      userId: "user-aarav",
      domain: "rainwaterharvesting.org",
      url: "https://www.rainwaterharvesting.org/urban/rooftop-filter-barrel-diy",
      title: "Simple Rooftop First-Flush Rainwater Filter for Home Gardens & Panel Rinsing",
      startedAt: "2026-12-20T16:10:00.000Z",
      endedAt: "2026-12-20T16:15:00.000Z",
      dwellMs: 300000,
      highlights: [
        "A ₹1,800 first-flush PVC diverter collects clean monsoon roof water ideal for rinsing dusty solar panels and watering balcony planters.",
      ],
      prunedExcerpt: "Capturing rooftop rainwater cuts tap-water use and provides soft mineral-free water that won't leave scale spots on solar glass.",
      readingDepth: "deep",
      discoveryOrigin: "background_tab",
      sessionIntentCluster: "Weekend Home Self-Reliance Detour",
      localWisdom: {
        takeaway: "A simple rooftop rainwater diverter gives soft, scale-free water for rinsing dusty solar panels AND watering balcony herbs.",
        honeyRelation: "Detour outside panel sizing, yet links roof maintenance to zero-waste water reuse.",
        trailThread: "Bridges rooftop solar upkeep with balcony gardening and low-waste home habits.",
        objectiveAlignment: "detour",
        emergentThemeHint: "Building a self-reliant, low-waste home",
      },
      aiTrailSummary: "Unbookmarked deep-read detour (5m 00s): rainwater filter for panel rinsing & balcony plants.",
    },
    {
      id: "evt-a7",
      userId: "user-aarav",
      domain: "solarreviews.com",
      url: "https://www.solarreviews.com/blog/dust-cleaning-loss-rooftop-panels",
      title: "How Dust Buildup Cuts Rooftop Solar Output by 15% in Dry Months",
      startedAt: "2026-12-20T16:16:00.000Z",
      endedAt: "2026-12-20T16:17:30.000Z",
      dwellMs: 90000,
      highlights: [],
      prunedExcerpt: "Bi-weekly soft-water rinsing restores full panel efficiency.",
      readingDepth: "moderate",
      sessionIntentCluster: "Weekend Home Self-Reliance Detour",
      localWisdom: {
        takeaway: "Rinsing panels every two weeks with soft water prevents a 15% dry-season dust drop.",
        honeyRelation: "Protects our 5-year payback target from avoidable dust losses.",
        trailThread: "Confirmed why soft rainwater helps solar glass stay scale-free.",
        objectiveAlignment: "moderate",
        emergentThemeHint: "Building a self-reliant, low-waste home",
      },
      aiTrailSummary: "Checked 15% dry-season dust loss and soft-water panel rinsing (1m 30s).",
    },
    {
      id: "evt-a8",
      userId: "user-aarav",
      domain: "consumerreports.org",
      url: "https://www.consumerreports.org/home-garden/inverter-warranty-checklist",
      title: "10-Year Hybrid Inverter Warranty Fine Print to Check",
      startedAt: "2026-12-21T10:00:00.000Z",
      endedAt: "2026-12-21T10:01:40.000Z",
      dwellMs: 100000,
      highlights: [],
      prunedExcerpt: "Verify local service-center turnaround times before buying an imported hybrid inverter.",
      readingDepth: "skimmed",
      sessionIntentCluster: "Vendor Warranty Check",
      localWisdom: {
        takeaway: "Pick a hybrid inverter brand with a local service center, not a mail-in warranty.",
        honeyRelation: "Practical vendor filter for the Family Solar hive.",
        trailThread: "Quick warranty check.",
        objectiveAlignment: "moderate",
      },
      aiTrailSummary: "Skimmed 10-year hybrid inverter local warranty checklist (1m 40s).",
    },
    {
      id: "evt-a9",
      userId: "user-aarav",
      domain: "theperfectloaf.com",
      url: "https://www.theperfectloaf.com/sourdough-discard-crackers-zero-waste",
      title: "Zero-Waste Sourdough Discard Rosemary Crackers",
      startedAt: "2026-12-22T18:00:00.000Z",
      endedAt: "2026-12-22T18:04:00.000Z",
      dwellMs: 240000,
      highlights: ["Turning starter discard into olive-oil crackers means zero flour ever goes in the bin."],
      prunedExcerpt: "Every gram of starter discard becomes crisp flatbread instead of kitchen waste.",
      readingDepth: "deep",
      sessionIntentCluster: "Zero-Waste Kitchen Baking",
      localWisdom: {
        takeaway: "Starter discard bakes straight into rosemary crackers so zero flour is wasted while maintaining a live culture.",
        honeyRelation: "Directly serves the Personal Sourdough hive's zero-waste kitchen goal.",
        trailThread: "Echoes the same closed-loop, zero-waste home instinct seen in balcony composting and rainwater reuse.",
        objectiveAlignment: "strong",
        emergentThemeHint: "Building a self-reliant, low-waste home",
      },
      aiTrailSummary: "Deep-read zero-waste sourdough discard cracker technique (4m 00s).",
    },
    // Click-linked event 7 steps after evt-a3 (outside +5 window, proving Click-Link + Local Wisdom!)
    {
      id: "evt-a-click-calculator",
      userId: "user-aarav",
      domain: "calculator.net",
      url: "https://www.calculator.net/solar-payback-worksheet",
      title: "Interactive 5 kW Rooftop Payback & Tariff Escalation Worksheet",
      startedAt: "2026-12-23T11:20:00.000Z",
      endedAt: "2026-12-23T11:24:10.000Z",
      dwellMs: 250000,
      highlights: ["Factoring 4% annual grid tariff hikes brings even a battery-backed system close to 4.8-year payback."],
      prunedExcerpt: "Rising utility rates shorten real-world solar + LFP battery payback.",
      readingDepth: "deep",
      clickSourceEventId: "evt-a3",
      discoveryOrigin: "click_link",
      sessionIntentCluster: "5 kW Solar Sizing & Payback",
      localWisdom: {
        takeaway: "Including 4%/yr electricity rate hikes brings a 5 kW + LFP battery system back under our 5-year payback ceiling (~4.8 yrs).",
        honeyRelation: "Reconciles battery cost with our 5-year payback goal.",
        trailThread: "Opened directly from a worksheet link inside the CleanTechnica 5 kW guide.",
        objectiveAlignment: "strong",
        emergentThemeHint: null,
      },
      aiTrailSummary: "Click-linked follow-up (4m 10s): modeled 4.8-year payback with 4% tariff escalation.",
    },
    // Priya's event (contains monsoon cloud-cover nuance that contrasts with Aarav's 4.0-yr sunny estimate!)
    {
      id: "evt-p1",
      userId: "user-priya",
      domain: "pv-magazine-india.com",
      url: "https://www.pv-magazine-india.com/2026/monsoon-generation-drop-lfp-sizing",
      title: "Real-World Monsoon Solar Generation Drops & LFP Battery Sizing",
      startedAt: "2026-12-19T14:00:00.000Z",
      endedAt: "2026-12-19T14:06:00.000Z",
      dwellMs: 360000,
      highlights: [
        "Four months of heavy monsoon cloud cover drop 5 kW daily output from 21 kWh to 9–11 kWh, stretching solar+battery payback to ~5.2 years before subsidies.",
        "A 5 kWh LFP battery comfortably bridges 4-hour evening outages for fans, Wi-Fi, lights, and refrigerator.",
      ],
      prunedExcerpt: "Accounting for monsoon cloud cover and battery cost yields a realistic 5.2-year pre-subsidy payback.",
      readingDepth: "deep",
      discoveryOrigin: "direct",
      sessionIntentCluster: "Monsoon Output & Battery Sizing",
      localWisdom: {
        takeaway: "Monsoon clouds halve output for 4 months (9–11 kWh/day), making pre-subsidy payback ~5.2 years rather than 4.0 years.",
        honeyRelation: "Challenges optimistic 4.0-year sunny-only estimates while confirming a 5 kWh LFP battery handles 4-hour cuts.",
        trailThread: "Stress-tested Aarav's 5 kW plan against real monsoon weather logs.",
        objectiveAlignment: "strong",
      },
      aiTrailSummary: "Deep-read monsoon solar output logs & 5 kWh LFP backup sizing (6m 00s).",
    },
    // Rohan's event (subsidy piece that resolves the payback gap!)
    {
      id: "evt-r1",
      userId: "user-rohan",
      domain: "pmsuryaghar.gov.in",
      url: "https://pmsuryaghar.gov.in/rooftop-solar-subsidy-slab-2026",
      title: "Residential Rooftop Solar Subsidy Slab & Net-Metering Approval Steps",
      startedAt: "2026-12-21T15:00:00.000Z",
      endedAt: "2026-12-21T15:04:00.000Z",
      dwellMs: 240000,
      highlights: ["Residential systems ≥3 kW qualify for a flat ₹78,000 direct bank subsidy when using approved domestic panels."],
      prunedExcerpt: "The ₹78,000 rooftop subsidy trims upfront cost by ~22%, pulling even monsoon-adjusted solar+battery payback down to ~4.1 years.",
      readingDepth: "deep",
      discoveryOrigin: "search_query",
      searchQuery: "rooftop solar residential subsidy 5kw",
      sessionIntentCluster: "Subsidy & Net-Metering",
      localWisdom: {
        takeaway: "A flat ₹78,000 residential subsidy applies to ≥3 kW setups using approved domestic panels, cutting payback by ~1 full year.",
        honeyRelation: "Brings Priya's realistic monsoon-adjusted payback from 5.2 years down to ~4.1 years — safely under our 5-year goal!",
        trailThread: "Checked government incentive rules after joining the Family Solar hive.",
        objectiveAlignment: "strong",
      },
      aiTrailSummary: "Verified ₹78,000 residential rooftop subsidy & net-metering steps (4m 00s).",
    },
  ];

  const bookmarks: BookmarkEntry[] = [
    {
      id: "bm-solar-sizing",
      creatorId: "user-aarav",
      creatorName: "Aarav Mehta",
      creatorInitials: "AM",
      url: "https://cleantechnica.com/2026/rooftop-solar-5kw-cost-payback-guide",
      domain: "cleantechnica.com",
      title: "Complete 5 kW Rooftop Solar Cost, Net-Metering & Payback Breakdown",
      userInsight:
        "A 5 kW hybrid-inverter setup covers our ~20 kWh/day home usage and produces clean power right on our own roof — estimated ~4.0-year payback in sunny conditions.",
      visibility: "project_level",
      themeId: "theme-home-energy",
      projectId: "proj-family-solar",
      taskId: "task-panels",
      anchorEventId: "evt-a3",
      createdAt: "2026-12-18T09:11:45.000Z",
      updatedAt: "2026-12-24T10:15:00.000Z",
    },
    {
      id: "bm-lfp-battery",
      creatorId: "user-aarav",
      creatorName: "Aarav Mehta",
      creatorInitials: "AM",
      url: "https://www.nytimes.com/wirecutter/reviews/home-battery-lfp-vs-lead-acid",
      domain: "wirecutter.nytimes.com",
      title: "Why LFP Home Batteries Outlast Lead-Acid for Solar Outage Backup",
      userInsight:
        "Go with a 5 kWh Lithium Iron Phosphate (LFP) battery — zero acid fumes indoors, 10-year lifespan, and way less long-term waste than replacing lead-acid every 3 years.",
      visibility: "project_level",
      themeId: "theme-home-energy",
      projectId: "proj-family-solar",
      taskId: "task-battery",
      anchorEventId: "evt-a4",
      createdAt: "2026-12-18T09:14:45.000Z",
      updatedAt: "2026-12-24T10:15:00.000Z",
    },
    {
      id: "bm-aarav-private-budget",
      creatorId: "user-aarav",
      creatorName: "Aarav Mehta",
      creatorInitials: "AM",
      url: "https://docs.personal-notes.example/family-savings-allocation",
      domain: "docs.personal-notes.example",
      title: "PRIVATE: Personal Fixed-Deposit Maturity & Emergency Cushion Notes",
      userInsight:
        "PRIVATE NOTE: My personal bank FD matures on Jan 15 — keeping ₹2.5L emergency buffer private while splitting panel costs.",
      visibility: "private",
      themeId: "theme-home-energy",
      projectId: "proj-family-solar",
      taskId: null,
      anchorEventId: null,
      createdAt: "2026-12-19T21:00:00.000Z",
      updatedAt: "2026-12-19T21:00:00.000Z",
    },
    {
      id: "bm-priya-monsoon",
      creatorId: "user-priya",
      creatorName: "Priya Nair",
      creatorInitials: "PN",
      url: "https://www.pv-magazine-india.com/2026/monsoon-generation-drop-lfp-sizing",
      domain: "pv-magazine-india.com",
      title: "Real-World Monsoon Solar Generation Drops & LFP Battery Sizing",
      userInsight:
        "Heads-up team: 4 months of monsoon clouds drop daily generation to ~10 kWh/day, so realistic payback with an LFP battery is ~5.2 years before subsidies (not 4.0 years). Still 100% handles 4-hour power cuts!",
      visibility: "project_level",
      themeId: "theme-home-energy",
      projectId: "proj-family-solar",
      taskId: "task-battery",
      anchorEventId: "evt-p1",
      createdAt: "2026-12-19T14:06:30.000Z",
      updatedAt: "2026-12-24T10:15:00.000Z",
    },
    {
      id: "bm-rohan-subsidy",
      creatorId: "user-rohan",
      creatorName: "Rohan Kulkarni",
      creatorInitials: "RK",
      url: "https://pmsuryaghar.gov.in/rooftop-solar-subsidy-slab-2026",
      domain: "pmsuryaghar.gov.in",
      title: "Residential Rooftop Solar Subsidy Slab & Net-Metering Approval Steps",
      userInsight:
        "Confirmed we get a flat ₹78,000 direct subsidy for ≥3 kW systems if we pick DCR-approved panels — that shaves a full year off payback!",
      visibility: "project_level",
      themeId: "theme-home-energy",
      projectId: "proj-family-solar",
      taskId: "task-subsidy",
      anchorEventId: "evt-r1",
      createdAt: "2026-12-21T15:04:30.000Z",
      updatedAt: "2026-12-21T15:05:00.000Z",
    },
    {
      id: "bm-personal-sourdough",
      creatorId: "user-aarav",
      creatorName: "Aarav Mehta",
      creatorInitials: "AM",
      url: "https://www.theperfectloaf.com/sourdough-discard-crackers-zero-waste",
      domain: "theperfectloaf.com",
      title: "Zero-Waste Sourdough Discard Rosemary Crackers",
      userInsight:
        "Love how nothing goes in the trash: leftover starter discard becomes crispy evening crackers in 18 minutes.",
      visibility: "private",
      themeId: "theme-kitchen-garden",
      projectId: "proj-personal-sourdough",
      taskId: null,
      anchorEventId: "evt-a9",
      createdAt: "2026-12-22T18:04:30.000Z",
      updatedAt: "2026-12-23T18:30:00.000Z",
    },
    {
      id: "bm-public-compost",
      creatorId: "user-aarav",
      creatorName: "Aarav Mehta",
      creatorInitials: "AM",
      url: "https://www.gardenersworld.com/how-to/grow-plants/balcony-composting-guide",
      domain: "gardenersworld.com",
      title: "Odor-Free Kitchen Scrap Composting on Small Balconies",
      userInsight:
        "Two parts dry coco-peat to one part vegetable peels keeps balcony terracotta composters completely odor-free and feeds basil & cherry tomatoes.",
      visibility: "project_level",
      themeId: "theme-kitchen-garden",
      projectId: "proj-public-gardening",
      taskId: "task-soil",
      anchorEventId: "evt-pub-1",
      createdAt: "2026-12-14T07:36:00.000Z",
      updatedAt: "2026-12-24T08:00:00.000Z",
    },
  ];

  const knowledgeCards: Record<string, KnowledgeCard> = {
    "bm-solar-sizing": {
      bookmarkId: "bm-solar-sizing",
      pagePart: {
        aiSummary:
          "Breaks down how a 5 kW mono-PERC rooftop solar system covers ~20–22 kWh/day of home electricity in clear weather, pairs with a hybrid inverter for battery readiness, and reaches ~4.0-year payback under sunny annual averages.",
        keyClaims: [
          "5 kW rooftop solar produces ~20–22 kWh/day on sunny days, matching a typical 3-bedroom home.",
          "Sunny-baseline net-metering payback averages ~4.0 years before battery storage costs.",
          "A hybrid inverter avoids rewiring when adding an LFP backup battery.",
        ],
        contentHash: "sha256:solar-5kw-guide",
      },
      personalPart: {
        personalTakeaways: [
          "Pinned takeaway: Use split strings or optimizers around our roof water tank so morning shade never drags down the whole 5 kW array.",
          "Combine with Rohan's ₹78,000 subsidy finding to keep total payback under 5 years even with battery backup.",
        ],
        concepts: [
          { name: "5 kW Hybrid Rooftop Solar", weight: 0.96 },
          { name: "Net-Metering Payback", weight: 0.89 },
          { name: "Shade String Splitting", weight: 0.82 },
        ],
        readingDepth: "deep",
        connections: [
          "Tempered by Priya's monsoon cloud-cover card (5.2-yr pre-subsidy payback) and resolved by Rohan's ₹78,000 subsidy card (~4.1-yr net payback).",
        ],
      },
      pinnedFields: ["personalTakeaways"],
      status: "ready",
      lastUpdatedAt: "2026-12-24T10:15:00.000Z",
    },
    "bm-lfp-battery": {
      bookmarkId: "bm-lfp-battery",
      pagePart: {
        aiSummary:
          "Compares Lithium Iron Phosphate (LFP) home batteries against lead-acid batteries, showing LFP offers 4,000+ charge cycles (~10+ years), deeper safe discharge (80%+), and zero indoor acid fumes.",
        keyClaims: [
          "LFP batteries deliver 4,000+ cycles vs ~1,000 cycles for tubular lead-acid.",
          "Zero maintenance or ventilation fumes make LFP safe for utility-room mounting.",
        ],
        contentHash: "sha256:wirecutter-lfp",
      },
      personalPart: {
        personalTakeaways: [
          "Pick a 5 kWh LFP pack over cheaper lead-acid so we don't replace dead batteries every 3 years.",
        ],
        concepts: [
          { name: "5 kWh LFP Backup Battery", weight: 0.93 },
          { name: "10-Year Cycle Longevity", weight: 0.86 },
        ],
        readingDepth: "deep",
        connections: [
          "Reinforced by Priya's monsoon backup calculation showing 5 kWh covers 4-hour evening cuts.",
        ],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-24T10:15:00.000Z",
    },
    "bm-aarav-private-budget": {
      bookmarkId: "bm-aarav-private-budget",
      pagePart: {
        aiSummary: "Personal household savings maturity schedule and emergency reserve notes.",
        keyClaims: ["Personal FD matures Jan 15 while keeping emergency cushion untouched."],
        contentHash: "sha256:private-fd-notes",
      },
      personalPart: {
        personalTakeaways: ["Strictly Private financial note — never shared with hive teammates."],
        concepts: [{ name: "Personal Savings Buffer", weight: 0.8 }],
        readingDepth: "moderate",
        connections: ["Private cell — blocked in code from Queen Bee Catch-Up Briefs."],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-19T21:00:00.000Z",
    },
    "bm-priya-monsoon": {
      bookmarkId: "bm-priya-monsoon",
      pagePart: {
        aiSummary:
          "Analyzes real Indian monsoon rooftop logs showing 5 kW daily output drops from ~21 kWh to 9–11 kWh during four rainy months, extending pre-subsidy solar+LFP payback to ~5.2 years while confirming 5 kWh LFP covers 4-hour power cuts.",
        keyClaims: [
          "Monsoon cloud cover cuts daily 5 kW output by ~50% for four months of the year.",
          "Pre-subsidy payback for 5 kW solar + 5 kWh LFP battery is ~5.2 years (longer than 4.0-yr sunny-only estimates).",
          "A 5 kWh LFP battery reliably powers fans, lights, Wi-Fi, and fridge through a 4-hour evening outage.",
        ],
        contentHash: "sha256:pv-monsoon-lfp",
      },
      personalPart: {
        personalTakeaways: [
          "Use monsoon-adjusted kWh numbers when comparing installer payback promises.",
          "5 kWh LFP is the sweet spot for essential evening backup without overspending.",
        ],
        concepts: [
          { name: "Monsoon Output Drop", weight: 0.95 },
          { name: "5 kWh Outage Sizing", weight: 0.91 },
        ],
        readingDepth: "deep",
        connections: [
          "Adjusts Aarav's sunny 4.0-yr payback estimate; pairs with Rohan's ₹78k subsidy to bring net payback back to ~4.1 years.",
        ],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-24T10:15:00.000Z",
    },
    "bm-rohan-subsidy": {
      bookmarkId: "bm-rohan-subsidy",
      pagePart: {
        aiSummary:
          "Outlines the 2026 residential rooftop solar subsidy slab (flat ₹78,000 for systems ≥3 kW using DCR-approved domestic panels) and the online DISCOM net-metering inspection workflow.",
        keyClaims: [
          "Systems ≥3 kW receive a capped ₹78,000 direct bank transfer after net-meter commissioning.",
          "Requires DCR-certified domestic solar modules and an empaneled vendor.",
        ],
        contentHash: "sha256:pmsuryaghar-2026",
      },
      personalPart: {
        personalTakeaways: [
          "Verify DCR panel certification on every vendor quote so we don't forfeit ₹78,000.",
        ],
        concepts: [
          { name: "₹78k Rooftop Subsidy", weight: 0.94 },
          { name: "DCR Panel Requirement", weight: 0.88 },
        ],
        readingDepth: "deep",
        connections: [
          "Pulls Priya's monsoon-adjusted 5.2-yr payback down to ~4.1 years — meeting the hive's <5-year objective.",
        ],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-21T15:05:00.000Z",
    },
    "bm-personal-sourdough": {
      bookmarkId: "bm-personal-sourdough",
      pagePart: {
        aiSummary:
          "Shows how unfed sourdough starter discard rolls directly into olive-oil and rosemary flatbread crackers so zero flour goes to waste.",
        keyClaims: ["Starter discard adds natural fermentation tang without needing extra leavening."],
        contentHash: "sha256:sourdough-crackers",
      },
      personalPart: {
        personalTakeaways: ["Bake discard crackers every Saturday morning while preheating the oven."],
        concepts: [{ name: "Zero-Waste Starter Discard", weight: 0.92 }],
        readingDepth: "deep",
        connections: ["Part of your cross-project Latent Theme on self-reliant, low-waste home rhythms."],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-23T18:30:00.000Z",
    },
    "bm-public-compost": {
      bookmarkId: "bm-public-compost",
      pagePart: {
        aiSummary:
          "Practical apartment composting guide showing a 2:1 dry coco-peat to wet kitchen peel ratio prevents odor and produces nutrient-dense potting soil in 45 days.",
        keyClaims: ["2:1 carbon-to-nitrogen layering eliminates fruit flies and smell on small balconies."],
        contentHash: "sha256:balcony-compost",
      },
      personalPart: {
        personalTakeaways: ["Keep a bag of dry coco-peat next to the terracotta bin for effortless layering."],
        concepts: [
          { name: "2:1 Balcony Composting", weight: 0.95 },
          { name: "Closed-Loop Kitchen Soil", weight: 0.89 },
        ],
        readingDepth: "deep",
        connections: [],
      },
      pinnedFields: [],
      status: "ready",
      lastUpdatedAt: "2026-12-24T08:00:00.000Z",
    },
  };

  const aaravThemes: LatentWisdomTheme[] = [
    {
      id: "wtheme-low-waste-home",
      title: "Building a self-reliant, low-waste home where outputs feed the next cycle",
      whyItMatters:
        "Decoded across your rooftop solar research, your sourdough kitchen notes, and your unbookmarked Sunday rainwater-harvesting detour: you consistently gravitate toward closed-loop home systems where rain rinses solar glass, kitchen peels feed balcony herbs, and starter discard becomes food.",
      season: "bridging",
      isGuidingQuestion: false,
      confirmed: true,
      projectNames: [
        "Family Rooftop Solar & Battery Plan",
        "Weekend Sourdough & Zero-Waste Kitchen",
        "Beginner Urban Balcony Gardening Guide",
      ],
      evidence: [
        {
          id: "ev-1",
          sourceType: "unbookmarked_detour",
          bookmarkId: null,
          title: "Simple Rooftop First-Flush Rainwater Filter for Home Gardens & Panel Rinsing",
          domain: "rainwaterharvesting.org",
          projectName: "Unbookmarked Sunday Detour",
          snippet:
            "Local Wisdom: A ₹1,800 rainwater diverter gives soft, scale-free water for rinsing dusty solar panels AND watering balcony herbs.",
        },
        {
          id: "ev-2",
          sourceType: "bookmark_insight",
          bookmarkId: "bm-lfp-battery",
          title: "Why LFP Home Batteries Outlast Lead-Acid for Solar Outage Backup",
          domain: "wirecutter.nytimes.com",
          projectName: "Family Rooftop Solar & Battery Plan",
          snippet:
            "User Insight: 10-year lifespan and way less long-term waste than replacing lead-acid every 3 years.",
        },
        {
          id: "ev-3",
          sourceType: "bookmark_insight",
          bookmarkId: "bm-personal-sourdough",
          title: "Zero-Waste Sourdough Discard Rosemary Crackers",
          domain: "theperfectloaf.com",
          projectName: "Weekend Sourdough & Zero-Waste Kitchen",
          snippet: "User Insight: Nothing goes in the trash — leftover starter discard becomes crispy crackers.",
        },
      ],
      promotedProjectId: null,
      updatedAt: "2026-12-24T10:15:00.000Z",
    },
    {
      id: "wtheme-honest-weather-math",
      title: "Stress-testing sunny brochure promises against real seasonal weather",
      whyItMatters:
        "Emerging from your dust-loss reading, water-tank shade notes, and tariff-escalation worksheet: you distrust best-case averages and look for how real dust, shade, and monsoon months behave.",
      season: "emerging",
      isGuidingQuestion: false,
      confirmed: false,
      projectNames: ["Family Rooftop Solar & Battery Plan"],
      evidence: [
        {
          id: "ev-4",
          sourceType: "unbookmarked_detour",
          bookmarkId: null,
          title: "How Dust Buildup Cuts Rooftop Solar Output by 15% in Dry Months",
          domain: "solarreviews.com",
          projectName: "Family Rooftop Solar & Battery Plan",
          snippet: "Local Wisdom: Bi-weekly soft-water rinsing prevents a 15% dry-season dust drop.",
        },
        {
          id: "ev-5",
          sourceType: "bookmark_insight",
          bookmarkId: "bm-solar-sizing",
          title: "Complete 5 kW Rooftop Solar Cost, Net-Metering & Payback Breakdown",
          domain: "cleantechnica.com",
          projectName: "Family Rooftop Solar & Battery Plan",
          snippet: "Pinned note: Split strings around roof water-tank shade.",
        },
      ],
      promotedProjectId: null,
      updatedAt: "2026-12-24T10:15:00.000Z",
    },
  ];

  const userThemesByUser: Record<string, LatentWisdomTheme[]> = {
    "user-aarav": aaravThemes,
    "user-priya": [
      {
        id: "wtheme-priya-grid",
        title: "Designing resilient home backup for real Indian monsoon grids",
        whyItMatters: "Decoded from your monsoon solar logs and LFP outage sizing notes.",
        season: "deepening",
        isGuidingQuestion: false,
        confirmed: true,
        projectNames: ["Family Rooftop Solar & Battery Plan"],
        evidence: [
          {
            id: "ev-p1",
            sourceType: "bookmark_insight",
            bookmarkId: "bm-priya-monsoon",
            title: "Real-World Monsoon Solar Generation Drops & LFP Battery Sizing",
            domain: "pv-magazine-india.com",
            projectName: "Family Rooftop Solar & Battery Plan",
            snippet: "User Insight: 4 months of monsoon clouds drop daily generation to ~10 kWh/day.",
          },
        ],
        promotedProjectId: null,
        updatedAt: "2026-12-24T10:15:00.000Z",
      },
    ],
    "user-rohan": [],
    "user-meera": [],
  };

  const wisdomTraces: Record<string, WisdomTraceSnapshot> = {
    "user-aarav::proj-family-solar": {
      userId: "user-aarav",
      projectId: "proj-family-solar",
      projectGoal: projects[0].goal,
      objectiveCoverageSummary:
        "Your recent foraging strongly covers 5 kW panel sizing, shade protection, and 5 kWh LFP battery longevity. One weekend detour explored rooftop rainwater harvesting — held neutrally as part of your cross-project low-waste home theme — while city subsidy paperwork is currently covered by Rohan.",
      objectiveTrace: [
        {
          id: "ot-1",
          eventId: "evt-a-click-calculator",
          bookmarkId: "bm-solar-sizing",
          title: "Interactive 5 kW Rooftop Payback & Tariff Escalation Worksheet",
          domain: "calculator.net",
          timestamp: "2026-12-23T11:24:10.000Z",
          alignment: "strong",
          localWisdomNote:
            "Factoring 4%/yr utility rate hikes brings 5 kW solar + LFP battery payback to ~4.8 years.",
          detourThemeLabel: null,
        },
        {
          id: "ot-2",
          eventId: "evt-a6-rainwater-detour",
          bookmarkId: null,
          title: "Simple Rooftop First-Flush Rainwater Filter for Home Gardens & Panel Rinsing",
          domain: "rainwaterharvesting.org",
          timestamp: "2026-12-20T16:15:00.000Z",
          alignment: "detour",
          localWisdomNote:
            "A ₹1,800 rainwater diverter yields soft, scale-free water for rinsing dusty solar panels and watering balcony herbs.",
          detourThemeLabel: "Building a self-reliant, low-waste home",
        },
        {
          id: "ot-3",
          eventId: "evt-a4",
          bookmarkId: "bm-lfp-battery",
          title: "Why LFP Home Batteries Outlast Lead-Acid for Solar Outage Backup",
          domain: "wirecutter.nytimes.com",
          timestamp: "2026-12-18T09:14:30.000Z",
          alignment: "strong",
          localWisdomNote:
            "5 kWh LFP lasts 10+ years (4,000+ cycles) with zero indoor fumes — beating lead-acid.",
          detourThemeLabel: null,
        },
      ],
      themes: aaravThemes,
      lastUpdatedAt: "2026-12-24T10:15:00.000Z",
    },
  };

  const understandingTabs: Record<string, UnderstandingTab> = {
    "user-aarav::proj-family-solar": {
      userId: "user-aarav",
      projectId: "proj-family-solar",
      overview:
        "Relative to our 5 kW solar + <5-year payback goal, you have a clear command of 20 kWh/day household sizing, water-tank shade protection, and LFP battery longevity, while relying on Priya for monsoon generation curves and Rohan for DCR subsidy rules.",
      statements: [
        {
          id: "st-a1",
          category: "solid_grasp",
          text: "You have a solid grasp of 5 kW hybrid-inverter sizing (~20 kWh/day baseline) and why water-tank shade requires split strings or optimizers.",
          supportingBookmarkIds: ["bm-solar-sizing"],
          correction: {
            action: "confirmed",
            calibratedConcepts: ["5 kW Hybrid Rooftop Solar"],
            updatedAt: "2026-12-22T19:00:00.000Z",
          },
        },
        {
          id: "st-a2",
          category: "solid_grasp",
          text: "You clearly understand why a 5 kWh Lithium Iron Phosphate (LFP) battery (4,000+ cycles, zero fumes) beats lead-acid over a 10-year home lifecycle.",
          supportingBookmarkIds: ["bm-lfp-battery"],
          correction: null,
        },
        {
          id: "st-a3",
          category: "partial_view",
          text: "You initially assumed a 4.0-year sunny payback, though you have started adjusting for tariff hikes while Priya mapped the 4-month monsoon cloud drop.",
          supportingBookmarkIds: ["bm-solar-sizing", "bm-priya-monsoon"],
          correction: null,
        },
        {
          id: "st-a4",
          category: "unexplored",
          text: "You have not yet reviewed the DCR domestic-panel certification paperwork needed to claim the ₹78,000 residential subsidy (covered by Rohan's card).",
          supportingBookmarkIds: ["bm-rohan-subsidy"],
          correction: null,
        },
      ],
      lastUpdatedAt: "2026-12-24T10:15:00.000Z",
    },
    "user-rohan::proj-family-solar": {
      userId: "user-rohan",
      projectId: "proj-family-solar",
      overview:
        "You have nailed the ₹78,000 rooftop subsidy and DCR panel rules, and are ready to catch up on Aarav's 5 kW sizing + LFP battery choices and Priya's monsoon output numbers.",
      statements: [
        {
          id: "st-r1",
          category: "solid_grasp",
          text: "You have a solid grasp of the ₹78,000 residential subsidy slab and DCR domestic panel requirement.",
          supportingBookmarkIds: ["bm-rohan-subsidy"],
          correction: null,
        },
        {
          id: "st-r2",
          category: "unexplored",
          text: "You have not yet reviewed Aarav's 5 kW hybrid-inverter sizing or Priya's monsoon generation & 5 kWh LFP outage calculations.",
          supportingBookmarkIds: ["bm-solar-sizing", "bm-priya-monsoon", "bm-lfp-battery"],
          correction: null,
        },
      ],
      lastUpdatedAt: "2026-12-21T15:10:00.000Z",
    },
  };

  const catchUpBriefs: Record<string, ProjectCatchUpBrief> = {
    "proj-family-solar": {
      projectId: "proj-family-solar",
      collectiveUnderstanding:
        "Together, the hive has a complete, realistic plan that meets our goal: a 5 kW rooftop solar array with a hybrid inverter and a 5 kWh LFP battery covers our ~20 kWh/day usage and 4-hour evening monsoon power cuts. While Priya showed that 4 months of monsoon clouds stretch pre-subsidy payback from Aarav's sunny 4.0-year estimate out to ~5.2 years, Rohan's ₹78,000 government subsidy (using DCR-approved panels) brings true net payback right back to ~4.1 years — comfortably inside our 5-year target.",
      claimComparisons: [
        {
          type: "contradiction",
          summary:
            "Payback assumption differs: Aarav's CleanTechnica card estimates ~4.0-year sunny payback, whereas Priya's monsoon log shows 4 rainy months halve output and stretch pre-subsidy solar+LFP payback to ~5.2 years (resolved once Rohan's ₹78,000 DCR subsidy is applied -> ~4.1 years net).",
          cardIds: ["bm-solar-sizing", "bm-priya-monsoon", "bm-rohan-subsidy"],
        },
        {
          type: "reinforced",
          summary:
            "Both Aarav's Wirecutter LFP review and Priya's outage-load study independently confirm a 5 kWh LFP battery safely powers essential evening loads for 4+ hours with a 10-year lifespan.",
          cardIds: ["bm-lfp-battery", "bm-priya-monsoon"],
        },
      ],
      memberStandings: [
        {
          userId: "user-aarav",
          displayName: "Aarav Mehta",
          avatarInitials: "AM",
          focusSummary:
            "Exploring 5 kW hybrid-inverter sizing (~20 kWh/day bill baseline), roof water-tank shade protection, and 10-year LFP vs lead-acid battery durability.",
          recentActivity: "Shared 2 Project-level Knowledge Cards and linked a 4% tariff-escalation payback worksheet.",
          sharedCardCount: 2,
        },
        {
          userId: "user-priya",
          displayName: "Priya Nair",
          avatarInitials: "PN",
          focusSummary:
            "Stress-testing solar output during 4 months of monsoon cloud cover (9–11 kWh/day) and verifying 5 kWh LFP capacity for 4-hour power cuts.",
          recentActivity: "Shared 1 Project-level card correcting sunny-only payback expectations.",
          sharedCardCount: 1,
        },
        {
          userId: "user-rohan",
          displayName: "Rohan Kulkarni",
          avatarInitials: "RK",
          focusSummary:
            "Mapping the ₹78,000 residential rooftop subsidy slab, DCR domestic panel requirement, and DISCOM net-meter approval steps.",
          recentActivity: "Joined recently and shared 1 Project-level card closing the payback gap.",
          sharedCardCount: 1,
        },
      ],
      viewerPosition:
        "You anchored the 5 kW sizing and LFP battery durability research. Reviewing Priya's monsoon drop numbers and Rohan's DCR subsidy rules completes your picture before requesting installer quotes.",
      viewerGaps: [
        "Exact 4-month monsoon generation drop (9–11 kWh/day) and 4-hour essential load math (covered by Priya Nair).",
        "DCR domestic panel certification required to unlock the ₹78,000 bank subsidy (covered by Rohan Kulkarni).",
      ],
      readingPath: [
        {
          step: 1,
          bookmarkId: "bm-priya-monsoon",
          title: "Real-World Monsoon Solar Generation Drops & LFP Battery Sizing",
          domain: "pv-magazine-india.com",
          creatorName: "Priya Nair",
          reason:
            "Shows why sunny 4.0-year brochure quotes stretch to 5.2 years in monsoon climates and confirms 5 kWh LFP backup.",
        },
        {
          step: 2,
          bookmarkId: "bm-rohan-subsidy",
          title: "Residential Rooftop Solar Subsidy Slab & Net-Metering Approval Steps",
          domain: "pmsuryaghar.gov.in",
          creatorName: "Rohan Kulkarni",
          reason:
            "Explains the DCR panel rule that unlocks ₹78,000 and brings monsoon-adjusted payback down to ~4.1 years.",
        },
      ],
      isPublicReadOnlyViewer: false,
      sourceCardCount: 4, // Strictly the 4 Project-level cards (Aarav's Private FD note is excluded!)
      agentIterationsUsed: 4,
      lastUpdatedAt: "2026-12-24T10:15:00.000Z",
    },
    "proj-public-gardening": {
      projectId: "proj-public-gardening",
      collectiveUnderstanding:
        "This public hive shares practical, chemical-free apartment balcony gardening guides, starting with odor-free 2:1 coco-peat terracotta composting that turns daily kitchen peels into rich herb soil in 45 days.",
      claimComparisons: [],
      memberStandings: [
        {
          userId: "user-aarav",
          displayName: "Aarav Mehta",
          avatarInitials: "AM",
          focusSummary: "Testing odor-free 2:1 coco-peat kitchen scrap composting for sunny balcony containers.",
          recentActivity: "Published foundational Balcony Composting Knowledge Card.",
          sharedCardCount: 1,
        },
        {
          userId: "user-priya",
          displayName: "Priya Nair",
          avatarInitials: "PN",
          focusSummary: "Curating drip-watering schedules for summer balcony planters.",
          recentActivity: "Co-maintaining public gardening guide.",
          sharedCardCount: 0,
        },
      ],
      viewerPosition: null,
      viewerGaps: [],
      readingPath: [
        {
          step: 1,
          bookmarkId: "bm-public-compost",
          title: "Odor-Free Kitchen Scrap Composting on Small Balconies",
          domain: "gardenersworld.com",
          creatorName: "Aarav Mehta",
          reason: "Foundational step for turning daily kitchen scraps into healthy balcony potting soil.",
        },
      ],
      isPublicReadOnlyViewer: false,
      sourceCardCount: 1,
      agentIterationsUsed: 3,
      lastUpdatedAt: "2026-12-24T08:00:00.000Z",
    },
  };

  const defaultPrivacy = (): PrivacySettings => ({
    captureEnabled: true,
    aiEnabled: true,
    intentGuardBeesEnabled: true,
    localWisdomRetentionDays: 30,
    builtInExclusions: ["incognito", "banking", "personal_email"],
    customExcludedDomains: ["myhealth-clinic.example", "payroll.office.example"],
    dailyAiUsed: 11,
    dailyAiLimit: 100,
    captureCoach: {
      shieldedSensitivePages: 38,
      bouncesMerged: 19,
      adaptations: [
        {
          id: "adapt-reading-pace",
          description: "Tuned your Deep-Read threshold from 8s to 6s per section based on your faster reading pace",
          active: true,
        },
        {
          id: "adapt-guard-clinic",
          description: "Intent-Aware Guard Bees auto-paused patient portal pages containing medical record headers",
          active: true,
        },
      ],
    },
  });

  const privacyByUser: Record<string, PrivacySettings> = {
    "user-aarav": defaultPrivacy(),
    "user-priya": defaultPrivacy(),
    "user-rohan": { ...defaultPrivacy(), dailyAiUsed: 3 },
    "user-meera": { ...defaultPrivacy(), dailyAiUsed: 0 },
  };

  return {
    users,
    themes,
    projects,
    members,
    tasks,
    events,
    bookmarks,
    knowledgeCards,
    understandingTabs,
    catchUpBriefs,
    wisdomTraces,
    userThemesByUser,
    privacyByUser,
  };
}
