import SummaryPage from './SummaryPage';
import TransactionsPage from './TransactionsPage';
import CategoriesPage from './CategoriesPage';
import GoalsPage from './GoalsPage';
import SettingsPage from './SettingsPage';
import AnalyticsReportsPage from './AnalyticsReportsPage';
import RecurringTransactionsPage from './RecurringTransactionsPage';
import AccountsManagerPage from './AccountsManagerPage';
import AssetsPortfolioPage from './AssetsPortfolioPage';

const PAGES = {
  summary: SummaryPage,
  transactions: TransactionsPage,
  categories: CategoriesPage,
  goals: GoalsPage,
  settings: SettingsPage,
  'analytics-reports': AnalyticsReportsPage,
  'recurring-transactions': RecurringTransactionsPage,
  'accounts-manager': AccountsManagerPage,
  'assets-portfolio': AssetsPortfolioPage,
};

export default function RoutedPage({ route, ...props }) {
  const Page = PAGES[route?.slug];
  if (!Page) return null;
  return <Page {...props} />;
}
