import { test, expect } from '@playwright/test';

test('Ctrl+K abre a paleta e "cd sobre" navega', async ({ page }) => {
  await page.goto('/pt/');
  await page.keyboard.press('Control+k');
  const paleta = page.getByRole('dialog', { name: 'Terminal de busca' });
  await expect(paleta).toBeVisible();
  await page.getByRole('combobox').fill('cd sobre');
  await expect(page.getByRole('option').first()).toContainText('Sobre'); // a pasta é dan/; o nome da página também acha
  await page.keyboard.press('Enter');
  await expect(page).toHaveURL(/\/pt\/sobre\/$/);
});

test('busca em texto completo (Pagefind) encontra o texto', async ({ page }) => {
  await page.goto('/es/');
  await page.locator('[data-abre-paleta]:visible').first().click();
  await page.getByRole('combobox').fill('enchufe');
  await expect(page.getByRole('option', { name: /MCP/ })).toBeVisible();
});

test('theme claro pela paleta', async ({ page }) => {
  await page.goto('/pt/');
  await page.keyboard.press('Control+k');
  await page.getByRole('combobox').fill('theme claro');
  await page.keyboard.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-tema', 'raiz-claro');
});
