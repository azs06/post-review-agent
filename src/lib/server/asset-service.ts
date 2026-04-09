import type { BucketLike } from '$lib/server/storage';

export async function putAsset(bucket: BucketLike, key: string, file: File) {
	await bucket.put(key, await file.arrayBuffer(), {
		httpMetadata: { contentType: file.type },
		customMetadata: { fileName: file.name }
	});
}

export async function deleteAsset(bucket: BucketLike, key: string) {
	await bucket.delete(key);
}
