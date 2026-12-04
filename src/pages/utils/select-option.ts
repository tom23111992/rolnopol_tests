import type { Locator } from '@playwright/test';

export const selectOptionContaining = async (select: Locator, text: string): Promise<void> => {
  const value = await select.locator('option', { hasText: text }).first().getAttribute('value');
  if (value === null) {
    throw new Error(`No option containing "${text}"`);
  }
  await select.selectOption(value);
};
