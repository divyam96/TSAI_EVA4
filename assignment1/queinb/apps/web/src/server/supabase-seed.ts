import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { UserProfile } from '@queinb/contracts';

const DEMO_USERS = [
  { email: 'divyam@queinb.app', displayName: 'Divyam' },
  { email: 'alice@queinb.app', displayName: 'Alice Chen' },
  { email: 'guest@example.com', displayName: 'Guest Viewer' },
] as const;

let seededDone = false;
let seedInFlight: Promise<void> | null = null;

function getSupabaseAdminClient(): SupabaseClient | null {
  const url = process.env.SUPABASE_URL ?? process.env.NEXT_PUBLIC_SUPABASE_URL;
  const secretKey =
    process.env.SUPABASE_SECRET_KEY ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !secretKey || secretKey === 'your-secret-key') {
    return null;
  }
  return createClient(url, secretKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

export async function ensureSupabaseAuthUser(
  adminClient: SupabaseClient,
  email: string,
  displayName: string
): Promise<UserProfile> {
  const normalized = email.trim().toLowerCase();

  // Check existing users first to avoid unnecessary createUser error noise
  const listed = await adminClient.auth.admin.listUsers({ page: 1, perPage: 200 });
  if (!listed.error) {
    const existing = listed.data.users.find(
      (u) => u.email?.toLowerCase() === normalized
    );
    if (existing) {
      return {
        id: existing.id,
        email: normalized,
        displayName,
      };
    }
  }

  const created = await adminClient.auth.admin.createUser({
    email: normalized,
    email_confirm: true,
    user_metadata: { display_name: displayName },
  });

  if (!created.error && created.data.user) {
    return {
      id: created.data.user.id,
      email: normalized,
      displayName,
    };
  }

  // Concurrent creation fallback: re-check listUsers
  const retryList = await adminClient.auth.admin.listUsers({ page: 1, perPage: 200 });
  const match = retryList.data?.users.find(
    (u) => u.email?.toLowerCase() === normalized
  );
  if (!match) {
    throw new Error(
      created.error?.message ?? `Unable to provision Supabase user ${normalized}`
    );
  }
  return {
    id: match.id,
    email: normalized,
    displayName,
  };
}

async function runDemoSeed(): Promise<void> {
  if (process.env.QUEINB_DATA_MODE !== 'supabase') {
    seededDone = true;
    return;
  }

  const adminClient = getSupabaseAdminClient();
  if (!adminClient) {
    return;
  }

  // 1. Ensure all 3 demo accounts exist in Supabase auth.users
  const resolvedUsers: Record<string, UserProfile> = {};
  for (const demo of DEMO_USERS) {
    resolvedUsers[demo.email] = await ensureSupabaseAuthUser(
      adminClient,
      demo.email,
      demo.displayName
    );
  }

  const divyam = resolvedUsers['divyam@queinb.app'];
  const alice = resolvedUsers['alice@queinb.app'];

  // 2. Check if sample projects are already seeded
  const existingProj = await adminClient
    .from('projects')
    .select('id')
    .eq('slug', 'q3-pricing-onboarding')
    .maybeSingle();

  if (existingProj.error) {
    // Table might not exist or DB error; let normal repo surface it
    return;
  }

  if (existingProj.data) {
    // Also ensure Alice's public showcase project exists (for Explore Public)
    const existingAlicePub = await adminClient
      .from('projects')
      .select('id')
      .eq('slug', 'design-systems-card-grids')
      .maybeSingle();
    if (!existingAlicePub.data && !existingAlicePub.error) {
      const { data: aliceTheme } = await adminClient
        .from('themes')
        .insert({ owner_id: alice.id, name: 'UX Patterns' })
        .select('id')
        .single();
      if (aliceTheme) {
        const { data: aliceProj } = await adminClient
          .from('projects')
          .insert({
            theme_id: aliceTheme.id,
            name: 'Design Systems & Card Grids',
            slug: 'design-systems-card-grids',
            visibility: 'public',
            created_by: alice.id,
          })
          .select('id')
          .single();
        if (aliceProj) {
          await adminClient.from('bookmarks').insert({
            creator_id: alice.id,
            creator_email: alice.email,
            creator_name: alice.displayName,
            url: 'https://m3.material.io/styles/color/overview',
            title: 'Material Design 3 — Tonal Color System',
            user_insight:
              'Using 90% pure white surfaces with 2% warm accents keeps dense knowledge cards calm and scannable.',
            visibility: 'project_level',
            theme_id: aliceTheme.id,
            project_id: aliceProj.id,
          });
        }
      }
    }
    seededDone = true;
    return;
  }

  const now = Date.now();
  const iso = (offsetMin: number) =>
    new Date(now + offsetMin * 60_000).toISOString();

  // 3. Seed Themes
  const { data: themes, error: themeErr } = await adminClient
    .from('themes')
    .insert([
      { owner_id: divyam.id, name: 'Product Research' },
      { owner_id: divyam.id, name: 'Engineering Systems' },
    ])
    .select('id, name');

  if (themeErr || !themes || themes.length < 2) {
    return;
  }

  const theme1 = themes.find((t) => t.name === 'Product Research') ?? themes[0];
  const theme2 = themes.find((t) => t.name === 'Engineering Systems') ?? themes[1];

  // 4. Seed Projects (creator auto-added as 'admin' by SQL trigger)
  const { data: projects, error: projErr } = await adminClient
    .from('projects')
    .insert([
      {
        theme_id: theme1.id,
        name: 'Competitive Landscape',
        slug: 'competitive-landscape',
        visibility: 'personal',
        created_by: divyam.id,
      },
      {
        theme_id: theme1.id,
        name: 'Q3 Pricing & Onboarding',
        slug: 'q3-pricing-onboarding',
        visibility: 'private_group',
        created_by: divyam.id,
      },
      {
        theme_id: theme2.id,
        name: 'Browser Extension Patterns',
        slug: 'browser-extension-patterns',
        visibility: 'public',
        created_by: divyam.id,
      },
    ])
    .select('id, slug');

  if (projErr || !projects || projects.length < 3) {
    return;
  }

  const projShared =
    projects.find((p) => p.slug === 'q3-pricing-onboarding') ?? projects[1];
  const projPublic =
    projects.find((p) => p.slug === 'browser-extension-patterns') ?? projects[2];

  // 5. Enroll Alice as member on Q3 Pricing & Onboarding
  await adminClient
    .from('project_members')
    .upsert(
      {
        project_id: projShared.id,
        user_id: alice.id,
        email: alice.email,
        display_name: alice.displayName,
        role: 'member',
      },
      { onConflict: 'project_id,email' }
    );

  // 6. Seed Tasks
  const { data: tasks } = await adminClient
    .from('tasks')
    .insert([
      { project_id: projShared.id, name: 'Tier Benchmarks' },
      { project_id: projShared.id, name: 'FTUE Teardowns' },
      { project_id: projPublic.id, name: 'MV3 Service Workers' },
    ])
    .select('id, name');

  const task1 = tasks?.find((t) => t.name === 'Tier Benchmarks');
  const task2 = tasks?.find((t) => t.name === 'FTUE Teardowns');
  const task3 = tasks?.find((t) => t.name === 'MV3 Service Workers');

  // 7. Seed 13 chronological Browsing Events for Divyam (±5 + Browse earlier/later)
  const sampleSites = [
    ['news.ycombinator.com', 'Hacker News — Research Tools Thread'],
    ['linear.app', 'Linear — Pricing & Teams'],
    ['notion.so', 'Notion — Workspace Cards Guide'],
    ['airtable.com', 'Airtable — Interface Designer Cards'],
    ['stripe.com', 'Stripe Docs — Usage Pricing'],
    ['raycast.com', 'Raycast — Pro Plan Breakdown'],
    ['figma.com', 'Figma — Collaborative Design Pricing'],
    ['arc.net', 'Arc Browser — Spaces & Folders'],
    ['developer.chrome.com', 'Chrome MV3 — Service Worker Lifecycle'],
    ['m3.material.io', 'Material Design 3 — Color System'],
    ['web.dev', 'Web.dev — Core Web Vitals'],
    ['github.com', 'GitHub — CRXJS Vite Plugin'],
    ['supabase.com', 'Supabase — Row Level Security Guide'],
  ];

  await adminClient.from('browsing_events').upsert(
    sampleSites.map(([domain, title], idx) => ({
      id: `seed_evt_${idx + 1}`,
      user_id: divyam.id,
      domain,
      url: `https://${domain}/article-${idx + 1}`,
      title,
      started_at: iso(-120 + idx * 8),
      ended_at: iso(-120 + idx * 8 + 5),
      dwell_ms: (2 + (idx % 4)) * 60_000,
      highlights:
        idx === 6 ? ['Transparent seat-based pricing with free viewers'] : [],
      page_excerpt: `Captured reading engagement on ${title}.`,
    })),
    { onConflict: 'id' }
  );

  // 8. Seed 4 Sample Bookmarks (strictly V1: User Insight + ±5 anchor)
  await adminClient.from('bookmarks').insert([
    {
      creator_id: divyam.id,
      creator_email: divyam.email,
      creator_name: divyam.displayName,
      url: 'https://figma.com/article-7',
      title: 'Figma — Collaborative Design Pricing',
      user_insight:
        'Strong benchmark for Q3: free read-only viewers drive organic sharing while editors pay per seat.',
      visibility: 'project_level',
      theme_id: theme1.id,
      project_id: projShared.id,
      task_id: task1?.id ?? null,
      anchor_event_id: 'seed_evt_7',
      created_at: iso(-72),
    },
    {
      creator_id: alice.id,
      creator_email: alice.email,
      creator_name: alice.displayName,
      url: 'https://linear.app/features',
      title: 'Linear — Fast Keyboard Onboarding',
      user_insight:
        'Notice how onboarding completes in under 30 seconds without forcing workspace configuration upfront.',
      visibility: 'project_level',
      theme_id: theme1.id,
      project_id: projShared.id,
      task_id: task2?.id ?? null,
      anchor_event_id: null,
      created_at: iso(-60),
    },
    {
      creator_id: divyam.id,
      creator_email: divyam.email,
      creator_name: divyam.displayName,
      url: 'https://airtable.com/article-4',
      title: 'Airtable — Interface Designer Cards',
      user_insight:
        'Private note: good spacing reference for 3-column card density on wide screens.',
      visibility: 'private',
      theme_id: theme1.id,
      project_id: projShared.id,
      task_id: task2?.id ?? null,
      anchor_event_id: 'seed_evt_4',
      created_at: iso(-90),
    },
    {
      creator_id: divyam.id,
      creator_email: divyam.email,
      creator_name: divyam.displayName,
      url: 'https://developer.chrome.com/article-9',
      title: 'Chrome MV3 — Service Worker Lifecycle',
      user_insight:
        'Keep event partitions flushed to chrome.storage.local before idle suspension so no dwell interval is lost.',
      visibility: 'project_level',
      theme_id: theme2.id,
      project_id: projPublic.id,
      task_id: task3?.id ?? null,
      anchor_event_id: 'seed_evt_9',
      created_at: iso(-50),
    },
  ]);

  // 9. Seed Exclusion Settings for Divyam
  await adminClient
    .from('user_exclusion_settings')
    .upsert(
      {
        user_id: divyam.id,
        capture_enabled: true,
        custom_excluded_domains: ['intranet.local'],
      },
      { onConflict: 'user_id' }
    );

  seededDone = true;
}

export async function ensureSupabaseDemoSeeded(): Promise<void> {
  if (seededDone || process.env.QUEINB_DATA_MODE !== 'supabase') {
    return;
  }
  if (!seedInFlight) {
    seedInFlight = runDemoSeed().finally(() => {
      seedInFlight = null;
    });
  }
  await seedInFlight;
}
