import {
  AlertsPage,
  AssignmentsPage,
  CommoditiesPage,
  FarmPage,
  FinancialPage,
  LoginPage,
  MarketplacePage,
  ProfilePage,
  RegisterPage,
} from '@pages';
import { test as base, type Page } from '@playwright/test';

export interface PageObjects {
  page: Page;
  loginPage: LoginPage;
  profilePage: ProfilePage;
  registerPage: RegisterPage;
  farmPage: FarmPage;
  assignmentsPage: AssignmentsPage;
  marketplacePage: MarketplacePage;
  financialPage: FinancialPage;
  alertsPage: AlertsPage;
  commoditiesPage: CommoditiesPage;
}

export const pageObjects = (page: Page): PageObjects => ({
  page,
  loginPage: new LoginPage(page),
  profilePage: new ProfilePage(page),
  registerPage: new RegisterPage(page),
  farmPage: new FarmPage(page),
  assignmentsPage: new AssignmentsPage(page),
  marketplacePage: new MarketplacePage(page),
  financialPage: new FinancialPage(page),
  alertsPage: new AlertsPage(page),
  commoditiesPage: new CommoditiesPage(page),
});

export const pagesTest = base.extend<Omit<PageObjects, 'page'>>({
  loginPage: async ({ page }, use) => {
    await use(new LoginPage(page));
  },
  profilePage: async ({ page }, use) => {
    await use(new ProfilePage(page));
  },
  registerPage: async ({ page }, use) => {
    await use(new RegisterPage(page));
  },
  farmPage: async ({ page }, use) => {
    await use(new FarmPage(page));
  },
  assignmentsPage: async ({ page }, use) => {
    await use(new AssignmentsPage(page));
  },
  marketplacePage: async ({ page }, use) => {
    await use(new MarketplacePage(page));
  },
  financialPage: async ({ page }, use) => {
    await use(new FinancialPage(page));
  },
  alertsPage: async ({ page }, use) => {
    await use(new AlertsPage(page));
  },
  commoditiesPage: async ({ page }, use) => {
    await use(new CommoditiesPage(page));
  },
});
