import type { Page } from '@playwright/test';

interface AppWindow {
  App?: { isInitialized?: boolean };
}

export abstract class BasePage {
  abstract readonly path: string;

  constructor(protected readonly page: Page) {}

  async open(): Promise<void> {
    await this.page.goto(this.path);
    await this.waitForAppReady();
  }

  get urlPattern(): RegExp {
    return new RegExp(`${this.path.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`);
  }

  protected async waitForAppReady(): Promise<void> {
    await this.page.waitForFunction(() => {
      const { App } = window as unknown as AppWindow;
      return App === undefined || App.isInitialized === true;
    });
  }
}
