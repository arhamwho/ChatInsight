import {
  BarChart3,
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
      { to: '/', label: 'Overview', icon: LayoutDashboard },
      { to: '/feedback', label: 'Feedback', icon: MessageSquareText },
      { to: '/sentiment', label: 'Sentiment', icon: BarChart3 },
      { to: '/topics', label: 'Topics', icon: Tags },
    ],
  },
  {
    label: 'Intelligence',
    items: [
      { to: '/insights', label: 'AI Insights', icon: Sparkles },
      { to: '/reports', label: 'Reports', icon: FileBarChart },
      { to: '/import', label: 'Import', icon: Upload },
      { to: '/evaluation', label: 'Evaluation', icon: FlaskConical },
    ],
  },
  {
    label: 'Workspace',
    items: [
      { to: '/about', label: 'Platform', icon: Info },
      { to: '/settings', label: 'Settings', icon: Settings },
    ],
  },
]

export const pageMeta = {
  '/': {
    title: 'Overview',
    subtitle: 'Volume, sentiment health, and emerging themes.',
  },
  '/feedback': {
    title: 'Feedback',
    subtitle: 'Search, filter, and review customer messages.',
  },
  '/sentiment': {
    title: 'Sentiment',
    subtitle: 'Positive, neutral, and negative distribution over time.',
  },
  '/topics': {
    title: 'Topics',
    subtitle: 'What customers talk about most — and where risk concentrates.',
  },
  '/insights': {
    title: 'AI Insights',
    subtitle: 'Executive findings grounded in your analysed feedback.',
  },
  '/reports': {
    title: 'Reports',
    subtitle: 'Monthly management summaries with downloadable PDFs.',
  },
  '/import': {
    title: 'Import',
    subtitle: 'Upload CSV feedback for cleaning and analysis.',
  },
  '/evaluation': {
    title: 'Evaluation',
    subtitle: 'Benchmark methods and measure classification quality.',
  },
  '/about': {
    title: 'Platform',
    subtitle: 'How ChatInsight turns feedback into business intelligence.',
  },
  '/settings': {
    title: 'Settings',
    subtitle: 'Account and system status.',
  },
}

export const sidebarTagline = 'Turn customer feedback into business intelligence'
