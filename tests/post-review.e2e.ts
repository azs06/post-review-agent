import { expect, test } from '@playwright/test';
import type { Page } from '@playwright/test';
import { Buffer } from 'node:buffer';

test.describe.configure({ mode: 'serial' });

const PNG_1X1 = Buffer.from(
	'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+aG8QAAAAASUVORK5CYII=',
	'base64'
);

async function createProject(page: Page, name: string) {
	await page.goto('/projects/create');
	await page.getByLabel('Project name').fill(name);
	await page.getByLabel('Project description').fill('A focused launch campaign for a product update.');
	await page.getByLabel('Voice notes').fill('Direct, calm, and specific.');
	await page.getByLabel('Do notes').fill('Lead with the user outcome.');
	await page.getByLabel("Don't notes").fill('Avoid hype language.');
	await page.getByRole('button', { name: 'Create project' }).click();
	await expect(page.getByRole('heading', { name })).toBeVisible();
}

test('creates a project with brand assets and saves review history', async ({ page }) => {
	await page.goto('/projects/create');

	await page.getByLabel('Project name').fill('Launch Review');
	await page.getByLabel('Project description').fill('A focused launch campaign for a product update.');
	await page.getByLabel('Voice notes').fill('Direct, calm, and specific.');
	await page.getByLabel('Do notes').fill('Lead with the user outcome.');
	await page.getByLabel("Don't notes").fill('Avoid hype language.');
	await page.getByLabel('Brand reference images').setInputFiles({
		name: 'brand.png',
		mimeType: 'image/png',
		buffer: PNG_1X1
	});

	await page.getByRole('button', { name: 'Create project' }).click();

	await expect(page.getByRole('heading', { name: 'Launch Review' })).toBeVisible();
	await expect(page.getByRole('heading', { name: 'Brand assets' })).toBeVisible();
	await expect(page.getByText('brand.png')).toBeVisible();

	await page.getByLabel('Platform').selectOption('linkedin');
	await page.getByLabel('Caption').fill('We shipped a better dashboard for busy teams.');
	await page.getByRole('button', { name: 'Review post' }).click();

	await expect(page.getByText('Review generated and saved.')).toBeVisible({ timeout: 15000 });
	await expect(page.getByRole('heading', { name: 'Review history' })).toBeVisible();
	await expect(page.getByText('Suggested rewrite')).toBeVisible();
});

test('submits a review with an image attachment', async ({ page }) => {
	await createProject(page, 'Creative Review');

	await page.getByLabel('Platform').selectOption('instagram');
	await page.getByLabel('Optional post image').setInputFiles({
		name: 'creative.png',
		mimeType: 'image/png',
		buffer: PNG_1X1
	});
	await page.getByLabel('Caption').fill('A cleaner product launch post with a visual.');
	await page.getByRole('button', { name: 'Review post' }).click();

	await expect(page.getByText('Review generated and saved.')).toBeVisible({ timeout: 15000 });
});

test('rejects unsupported uploads and oversized files', async ({ page }) => {
	await page.goto('/projects/create');

	await page.getByLabel('Project name').fill('Validation Review');
	await page.getByLabel('Project description').fill('Validation scenarios.');
	await page.getByLabel('Brand reference images').setInputFiles({
		name: 'notes.txt',
		mimeType: 'text/plain',
		buffer: Buffer.from('not an image')
	});
	await page.getByRole('button', { name: 'Create project' }).click();
	await expect(page.getByText('Only PNG, JPEG, and WebP images are supported.')).toBeVisible();

	await createProject(page, 'Oversize Review');
	await page.getByLabel('Optional post image').setInputFiles({
		name: 'huge.png',
		mimeType: 'image/png',
		buffer: Buffer.alloc(8 * 1024 * 1024 + 1, 1)
	});
	await page.getByLabel('Caption').fill('Testing the upload limit.');
	await page.getByRole('button', { name: 'Review post' }).click();
	await expect(page.getByText('Image uploads must be smaller than 8MB.')).toBeVisible();
});
