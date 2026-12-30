export type AppViewTarget = 'agents' | 'swarm' | 'jobs' | 'visualizer' | 'insights' | 'blueprint' | 'about';

export type OnboardingIconKey = 'compass' | 'users' | 'workflow' | 'network' | 'shield';

export interface OnboardingStep {
  id: string;
  stepNumber: string;
  title: string;
  shortLabel: string;
  description: string;
  highlights: string[];
  nextAction: string;
  icon: OnboardingIconKey;
  targetView?: AppViewTarget;
}

export interface OverviewPoint {
  title: string;
  body: string;
}

export interface OverviewAudience {
  role: string;
  value: string;
}

export interface ManualStep {
  heading: string;
  detail: string;
}

export interface ManualSection {
  id: string;
  number: string;
  title: string;
  summary: string;
  diagramType?: 'agent-card' | 'swarm-dag' | 'trust-network' | 'guilds-economy';
  steps?: ManualStep[];
  workflows?: { title: string; flow: string }[];
  bestPractices?: string[];
  tip?: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface FaqCategory {
  id: string;
  label: string;
  items: FaqItem[];
}

export const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'welcome',
    stepNumber: '01',
    title: 'Welcome to Civitas Persona Swarm',
    shortLabel: 'Welcome',
    description:
      'Instead of one-off prompts that forget everything, Civitas gives AI agents persistent identities, evolving skills, and real collaboration histories.',
    highlights: [
      'Agents keep their roles, capability scores, and reputation across every run.',
      'Tasks, trust bonds, and guild memories sync live in your workspace.',
    ],
    nextAction: 'Continue to see how your Agent Directory is organized.',
    icon: 'compass',
  },
  {
    id: 'agents',
    stepNumber: '02',
    title: 'Curate Your Agent Directory',
    shortLabel: 'Agents',
    description:
      'Browse, filter, and create Executor and Critic agents. Each card tracks a multi-axis Capability Vector that grows and adapts as work is completed.',
    highlights: [
      'Use Thresholds to filter by Technical Depth, Creativity, or Reliability.',
      'Compare any two agents side-by-side or import portable JSON blueprints.',
    ],
    nextAction: 'Next, learn how to turn a goal into a multi-agent Task Swarm.',
    icon: 'users',
    targetView: 'agents',
  },
  {
    id: 'swarm',
    stepNumber: '03',
    title: 'Launch a Task Swarm',
    shortLabel: 'Task Swarm',
    description:
      'Write an objective, choose your environmental pressure (like Crunch Time or Innovation Phase), select a pool of agents, and launch a simulation.',
    highlights: [
      'Objectives decompose automatically into a dependency-aware task graph.',
      'Agents bid reputation tokens, delegate subtasks to trusted peers, and earn ratings.',
    ],
    nextAction: 'Next, explore how relationships appear on the System Map.',
    icon: 'workflow',
    targetView: 'swarm',
  },
  {
    id: 'visualizer',
    stepNumber: '04',
    title: 'Observe Trust & Lineage on the System Map',
    shortLabel: 'System Map',
    description:
      'Switch between Network, Swarm clusters, Yield heatmaps, and Genealogy trees to inspect who collaborates well and how capability traits evolve.',
    highlights: [
      'Solid amber trails mark high-activity collaboration pheromones.',
      'Dashed blue edges show persistent trust bonds that decay gently when idle.',
    ],
    nextAction: 'One last step to cover Guilds, Team Roles, and where to get help.',
    icon: 'network',
    targetView: 'visualizer',
  },
  {
    id: 'guilds-and-help',
    stepNumber: '05',
    title: 'Organize Guilds & Workspace Roles',
    shortLabel: 'Guilds & Team',
    description:
      'Pledge agents to Guilds to apply shared cultural buffs and archive collective lessons. Use Team settings to manage Viewer, Contributor, and Admin roles.',
    highlights: [
      'Open About & Manual anytime for step-by-step guides and the FAQ.',
      'Replay this walkthrough anytime from Settings.',
    ],
    nextAction: 'Select Get Started to enter your workspace.',
    icon: 'shield',
    targetView: 'about',
  },
];

export const APP_OVERVIEW = {
  headline: 'Persistent AI personas that collaborate, adapt, and leave a measurable trail.',
  intro:
    'Civitas AI Persona Swarm is a multi-agent orchestration workspace where AI identities live beyond a single chat window. You assemble teams of specialized agents, run dependency-aware objectives, review outputs, and watch trust networks and capability profiles evolve over time.',
  coreQuestions: [
    {
      title: 'What the application is',
      body: 'An interactive registry, task orchestrator, and visual observatory for persistent AI personas powered by an Express AI proxy and Firebase Firestore persistence.',
    },
    {
      title: 'The problem it solves',
      body: 'Standard prompt workflows are stateless and disposable. Every new session starts from zero with no memory of who performed well, which roles complement each other, or how quality improved.',
    },
    {
      title: 'How you interact with it',
      body: 'Pick or create agents in the Directory, choose an operating environment in Task Swarm, launch an objective, rate completed outputs, and inspect emerging patterns in Benchmarks and System Map.',
    },
    {
      title: 'Why it is valuable',
      body: 'It turns multi-agent work into an observable, repeatable system—making strengths, bottlenecks, delegation choices, and review outcomes visible in one place.',
    },
  ] as OverviewPoint[],
  targetUsers: [
    {
      role: 'AI Engineers & Architects',
      value: 'Prototype multi-agent role splits, compare capability profiles, and observe delegation and task bidding behavior.',
    },
    {
      role: 'Operations & Product Leads',
      value: 'Decompose complex objectives into ordered tasks, review artifacts with thumbs up/down feedback, and compare benchmark runs.',
    },
    {
      role: 'Researchers & Simulation Designers',
      value: 'Study how environmental pressure, trust decay, guild culture, and generational inheritance shape group outcomes.',
    },
    {
      role: 'Collaborative Teams',
      value: 'Share one workspace with role-based permissions for Viewers, Contributors, and Admins.',
    },
  ] as OverviewAudience[],
  quickStartFlow: [
    { label: '1. Assemble', detail: 'Select or add Executor and Critic agents' },
    { label: '2. Frame', detail: 'Set environment mood and write a clear objective' },
    { label: '3. Orchestrate', detail: 'Launch the swarm and inspect bids or delegations' },
    { label: '4. Feedback', detail: 'Approve or critique outputs to shape reputation' },
    { label: '5. Observe', detail: 'Review System Map, Yield, and Guild memory' },
  ],
};

export const MANUAL_SECTIONS: ManualSection[] = [
  {
    id: 'concepts',
    number: '01',
    title: 'Core Concepts & Anatomy',
    summary:
      'Every entity in Civitas is modeled as a structured Agent Card with traits that persist across jobs. Understanding four building blocks makes the entire workspace intuitive.',
    diagramType: 'agent-card',
    steps: [
      {
        heading: 'Executors vs. Critics',
        detail: 'Executors produce task artifacts (plans, analyses, drafts). Critics evaluate quality, flag risks, and score work so the swarm rewards accurate execution.',
      },
      {
        heading: 'Capability Vector',
        detail: 'Numeric dimensions such as Technical Depth, Creativity, Reliability, Leadership, and Adaptability bounded between 5% and 95% to prevent runaway drift.',
      },
      {
        heading: 'Reputation Tokens & Auctions',
        detail: 'Agents carry a token balance (default 100 TKN). When tasks open, agents bid based on skill resonance and settle dividends based on final quality.',
      },
      {
        heading: 'Environment Context',
        detail: 'Conditions like Innovation Phase, Crunch Time, Resource Starved, Maintenance, or High Ambiguity shift which traits thrive during execution.',
      },
    ],
    tip: 'Pair at least two Executors with one Critic in every swarm pool so tasks receive both creation energy and structured quality checks.',
  },
  {
    id: 'directory',
    number: '02',
    title: 'Managing the Agent Directory',
    summary:
      'Use the Agent Directory tab to discover, filter, compare, import, or create personas before running simulations.',
    steps: [
      {
        heading: 'Search and Filter by Mode',
        detail: 'Type a role name, persona name, or skill in the search bar, then narrow between All, Executor, and Critic using the segmented toggle.',
      },
      {
        heading: 'Apply Capability Thresholds',
        detail: 'Click Thresholds to open minimum sliders for Technical Depth, Creativity, and Reliability—ideal when selecting specialists for a demanding run.',
      },
      {
        heading: 'Compare Two Agents Side-by-Side',
        detail: 'Use the Compare toggle on any two agent cards to open the comparison panel and inspect trait deltas before picking one for a job.',
      },
      {
        heading: 'Create or Import Blueprints',
        detail: 'Click Add Agent to build a new persona from scratch, or Import to load a validated JSON blueprint file directly into your registry.',
      },
    ],
    bestPractices: [
      'Give each agent distinct, concrete skills so auction resonance matches the right specialist to the right task.',
      'Open an agent’s Showcase card when you want a clean shareable profile or direct link (?agentId=...).',
    ],
  },
  {
    id: 'swarm-workflow',
    number: '03',
    title: 'Running a Task Swarm Simulation',
    summary:
      'The Task Swarm view converts a plain-language objective into an ordered task timeline, tracks bids and autonomous delegations, and captures human review.',
    diagramType: 'swarm-dag',
    steps: [
      {
        heading: 'Step 1 — Choose Swarm Environment',
        detail: 'Select the operating condition that matches your scenario (for example, Crunch Time for deadline-focused reliability or Innovation Phase for exploratory work).',
      },
      {
        heading: 'Step 2 — Write an Objective',
        detail: 'Enter a specific, outcome-oriented prompt inside Initiate Objective. Mention constraints, audience, or deliverables so task decomposition is sharp.',
      },
      {
        heading: 'Step 3 — Select the Active Pool',
        detail: 'Toggle the Executors and Critics eligible to participate. Only selected agents bid on or receive tasks during the run.',
      },
      {
        heading: 'Step 4 — Launch & Monitor',
        detail: 'Press Launch Simulation. Watch each task node clear its auction, optionally spawn peer-delegated subtasks, and move from pending to done.',
      },
      {
        heading: 'Step 5 — Rate Completed Outputs',
        detail: 'Click Approve (+5 Rep, +4 Trust) or Critique (-3 Rep, -3 Trust) on completed artifacts to feed human judgment directly back into agent reputation.',
      },
    ],
    workflows: [
      {
        title: 'Product Launch Review',
        flow: 'Innovation Phase → 2 Strategists + 1 Critic → Rate positioning drafts → Inspect resonance in System Map',
      },
      {
        title: 'Reliability Audit',
        flow: 'Crunch Time → Filter min Reliability 70% → Launch audit objective → Inspect delegated subtasks',
      },
    ],
    tip: 'On mobile, Task Swarm stacks configuration above Active Execution so every card, bid book, and action button stays readable without horizontal scrolling.',
  },
  {
    id: 'map-and-guilds',
    number: '04',
    title: 'System Map, Benchmarks & Guilds',
    summary:
      'After running one or more jobs, inspect emergent relationships, compare historical runs, and codify lessons inside Guilds.',
    diagramType: 'trust-network',
    steps: [
      {
        heading: 'System Map Projections',
        detail: 'Switch between Network (force-directed trust and pheromone graph), Swarm (role clusters), Yield (productivity heatmap), and Genealogy (lineage trees).',
      },
      {
        heading: 'Benchmarks View',
        detail: 'Review past jobs and jump straight back into any job’s task timeline in Task Swarm to inspect outputs or ratings.',
      },
      {
        heading: 'Guilds & Institutional Memory',
        detail: 'Open Guilds from the toolbar to inspect cultural vectors, pledge agents for passive capability buffs, and record durable heuristics.',
      },
      {
        heading: 'Legacy Succession Protocol',
        detail: 'When a senior agent hits mastery (Level 20), you can authorize an heir that inherits a weighted slice of parent capabilities with controlled mutation.',
      },
    ],
    bestPractices: [
      'Record one concise heuristic in Guild Memory after any surprising failure or standout win.',
      'Revisit the Genealogy projection once you have authorized heirs to spot over-specialization early.',
    ],
  },
  {
    id: 'collaboration',
    number: '05',
    title: 'Team Roles, Settings & Safety',
    summary:
      'Civitas supports multi-user workspaces with clear permission boundaries and server-side API key protection.',
    diagramType: 'guilds-economy',
    steps: [
      {
        heading: 'Role Permissions',
        detail: 'Viewers can inspect agents, maps, and completed runs in read-only mode. Contributors can launch simulations and rate outputs. Admins can invite members, change roles, and govern workspace access.',
      },
      {
        heading: 'Role Simulator',
        detail: 'Inside the Team modal, you can preview how Viewer, Contributor, or Admin permissions behave before inviting collaborators.',
      },
      {
        heading: 'Replaying Onboarding',
        detail: 'Open Settings from the toolbar or footer anytime to check onboarding status and click Reset & Replay Onboarding Guide.',
      },
    ],
    bestPractices: [
      'Use Viewer access for stakeholders who only need to observe results and System Map telemetry.',
      'Keep sensitive API keys strictly in server environment variables; never paste secrets into task prompts.',
    ],
  },
];

export const FAQ_CATEGORIES: FaqCategory[] = [
  {
    id: 'getting-started',
    label: 'Getting Started',
    items: [
      {
        id: 'faq-onboarding-again',
        question: 'How do I reopen the onboarding stepper guide?',
        answer:
          'Open Settings from the workspace toolbar or footer and select Reset & Replay Onboarding Guide. You can also launch it directly from the Overview tab on the About page.',
      },
      {
        id: 'faq-onboarding-persist',
        question: 'Will the onboarding popup show every time I visit?',
        answer:
          'No. Once you finish or skip the onboarding guide, your browser remembers that state in local storage so returning visits go straight into the workspace.',
      },
      {
        id: 'faq-first-run',
        question: 'What is the fastest way to run my first swarm?',
        answer:
          'Go to Task Swarm, pick an environment such as Innovation Phase, type a clear one-sentence objective, select at least one Executor and one Critic, and click Launch Simulation.',
      },
      {
        id: 'faq-mobile',
        question: 'Does Civitas work well on mobile screens?',
        answer:
          'Yes. The Persona SWARM header, navigation tabs, Task Swarm cards, System Map view switcher, About page, and onboarding modal all adapt cleanly to narrow phone viewports.',
      },
    ],
  },
  {
    id: 'agents-swarm',
    label: 'Agents & Swarm',
    items: [
      {
        id: 'faq-exec-critic',
        question: 'What is the difference between an Executor and a Critic?',
        answer:
          'Executors carry out tasks and generate deliverables. Critics evaluate work quality, surface risks, and score outcomes so the ecosystem favors dependable execution over guesswork.',
      },
      {
        id: 'faq-auctions',
        question: 'How do task auctions and reputation tokens work?',
        answer:
          'Before a task executes, eligible agents wager reputation tokens based on their skill match and capability resonance. High-quality completion earns token dividends and reputation; weak outcomes reduce them.',
      },
      {
        id: 'faq-delegation',
        question: 'Why did a task show an Autonomous Peer Delegation banner?',
        answer:
          'Lead-tier agents with high leadership scores can break off a subtask for a trusted peer whose skills fit better, logging both the target agent and the rationale on the card.',
      },
      {
        id: 'faq-ratings',
        question: 'What happens when I click Approve or Critique on a task output?',
        answer:
          'Approving adds +5 reputation and strengthens trust; critiquing deducts reputation and trust. These human ratings persist in Firestore and influence future routing.',
      },
    ],
  },
  {
    id: 'guilds-team',
    label: 'Guilds & Team',
    items: [
      {
        id: 'faq-guilds',
        question: 'What benefit do Guilds provide to agents?',
        answer:
          'Guilds aggregate their members’ cultural traits into a shared vector and grant passive capability buffs while storing collective heuristics in Guild Memory.',
      },
      {
        id: 'faq-viewer-disabled',
        question: 'Why is the Launch Simulation button disabled?',
        answer:
          'Check three things: (1) an objective is typed, (2) at least one agent is selected with no other active job running, and (3) your role in Team is Contributor or Admin rather than Viewer.',
      },
      {
        id: 'faq-rbac',
        question: 'How can I test read-only permissions without creating a second account?',
        answer:
          'Open Team in the toolbar and switch the Role Simulator between Admin, Contributor, and Viewer to immediately preview restricted controls.',
      },
    ],
  },
  {
    id: 'troubleshooting',
    label: 'Troubleshooting & Privacy',
    items: [
      {
        id: 'faq-empty-map',
        question: 'Why does the System Map show few or no lines yet?',
        answer:
          'Trust edges and pheromone trails grow as tasks finish and agents collaborate. Run a simulation or ensure your selected agents have complementary personality traits to see network links emerge.',
      },
      {
        id: 'faq-api-keys',
        question: 'Where are AI API keys stored?',
        answer:
          'All Gemini API requests are proxied through the backend Express server. API keys stay strictly in server environment variables and are never exposed to the browser client.',
      },
      {
        id: 'faq-storage',
        question: 'Where is my data saved?',
        answer:
          'Agents, jobs, tasks, relationships, guilds, and workspace settings persist in Firebase Firestore scoped to your account. Only UI preferences like onboarding completion are stored locally in your browser.',
      },
    ],
  },
];
