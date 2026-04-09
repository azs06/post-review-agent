import type { Handle } from '@sveltejs/kit';

export const handle: Handle = async ({ event, resolve }) => {
	event.locals.userEmail = event.request.headers.get('cf-access-authenticated-user-email');
	return resolve(event);
};
