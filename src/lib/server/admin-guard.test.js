import { describe, expect, it } from 'vitest';

// The hook only refuses writes; page visits rely on every admin page guarding itself.
const ADMIN_ROUTE = /\/routes\/(admin|people|events|event-types|users|settings)\//;
const modules = Object.entries(import.meta.glob('../../routes/**/+page.server.js')).filter(
	([path]) => ADMIN_ROUTE.test(path)
);

const locals = {
	user: { id: 2, role: 'USER', mustChangePassword: false },
	locale: 'en',
	csrf: 'x',
	db: null
};

describe('admin pages refuse a non-admin', () => {
	it('finds the admin pages', () => {
		expect(modules.length).toBeGreaterThanOrEqual(8);
	});

	it.each(modules)('%s', async (_path, importer) => {
		const { load } = await importer();
		await expect(async () =>
			load({ locals, params: { id: '1' }, url: new URL('http://localhost/admin') })
		).rejects.toMatchObject({ status: 403 });
	});
});
