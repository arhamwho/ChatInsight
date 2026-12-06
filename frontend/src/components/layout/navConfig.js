import {
  BarChart3,
  Brain,
  FileBarChart,
  Info,
  LayoutDashboard,
  MessageSquareText,
  Settings,
  Sparkles,
  Tags,
  Upload,
  FlaskConical,
} from 'lucide-react'

export const navSections = [
  {
    label: 'Analytics',
    items: [
      { to: '/', label: 'Overview', icon: LayoutDashboard, description: 'KPIs and trends at a glance' },
      { to: '/feedback', label: 'Feedback Explorer', icon: MessageSquareText, description: 'Browse and filter raw feedback' },
      { to: '/sentiment', label: 'Sentiment Analysis', icon: BarChart3, description: 'Positive, neutral, and negative signals' },
      { to: '/topics', label: 'Topic Analysis', icon: Tags, description: 'Emerging themes across feedback' },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/insights', label: 'AI Insights', icon: Sparkles, description: 'Gemini-powered strategic insights' },
      { to: '/reports', label: 'Monthly Reports', icon: FileBarChart, description: 'Executive PDF-ready reports' },
      { to: '/import', label: 'Import Dataset', icon: Upload, description: 'Upload CSV feedback files' },
      { to: '/evaluation', label: 'Model Evaluation', icon: FlaskConical, description: 'Labelled samples and accuracy metrics' },
    ],
  },
  {
    label: 'System',
    items: [
      { to: '/about', label: 'About', icon: Info, description: 'Case study and project scope' },
      { to: '/settings', label: 'Settings', icon: Settings, description: 'Health, account, and configuration' },
    ],
  },
]

export const pageMeta = {
  '/': {
    title: 'Overview',
    subtitle: 'Monitor feedback volume, sentiment health, and key product signals.',
  },
  '/feedback': {
    title: 'Feedback Explorer',
    subtitle: 'Search, filter, and inspect individual customer comments.',
  },
  '/sentiment': {
    title: 'Sentiment Analysis',
    subtitle: 'Track emotional tone distribution and shifts over time.',
  },
  '/topics': {
    title: 'Topic Analysis',
    subtitle: 'Discover recurring themes, pain points, and opportunities.',
  },
  '/insights': {
    title: 'AI Insights',
    subtitle: 'Generate strategic findings from aggregated feedback (Gemini when configured).',
  },
  '/reports': {
    title: 'Monthly Reports',
    subtitle: 'Generate and download executive monthly narrative reports.',
  },
  '/import': {
    title: 'Import Dataset',
    subtitle: 'Bring in customer feedback from CSV sources.',
  },
  '/evaluation': {
    title: 'Model Evaluation',
    subtitle: 'Compare case-study benchmarks and run labelled-sample evaluation.',
  },
  '/about': {
    title: 'About',
    subtitle: 'ChatInsight capstone case study and dataset scope.',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'API health, account details, and environment notes.',
  },
}

export const sidebarTagline = 'Turn Customer Feedback Into Business Intelligence'

export const docsHint = {
  icon: Brain,
  title: 'AI boundary',
  body: 'Demo-labelled records use seeded rules. Gemini results appear only after a successful API analysis.',
}