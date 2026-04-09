import { PLATFORM_LABELS } from '$lib/constants';
import type { BucketLike } from '$lib/server/storage';
import type { CreateReviewInput, ProjectAsset, ProjectProfile } from '$lib/types';

const REVIEW_IMAGE_DETAIL = 'high';

function bytesToBase64(bytes: Uint8Array) {
	let binary = '';
	const chunkSize = 0x8000;

	for (let index = 0; index < bytes.length; index += chunkSize) {
		binary += String.fromCharCode(...bytes.subarray(index, index + chunkSize));
	}

	return btoa(binary);
}

async function assetToDataUrl(bucket: BucketLike, asset: ProjectAsset) {
	const object = await bucket.get(asset.r2_key);
	if (!object) {
		return null;
	}

	const bytes = new Uint8Array(await object.arrayBuffer());
	const mimeType = object.httpMetadata?.contentType ?? asset.mime_type;

	return `data:${mimeType};base64,${bytesToBase64(bytes)}`;
}

export async function buildReviewInput(args: {
	project: ProjectProfile;
	assets: ProjectAsset[];
	bucket: BucketLike;
	review: CreateReviewInput;
	postImage?: File | null;
}) {
	const content: Array<
		{ type: 'input_text'; text: string } | { type: 'input_image'; image_url: string; detail: 'high' }
	> = [
		{
			type: 'input_text',
			text: [
				`Project name: ${args.project.name}`,
				`Website: ${args.project.website_url || 'None provided.'}`,
				`Project description: ${args.project.description}`,
				`Voice notes: ${args.project.voice_notes || 'None provided.'}`,
				`Do notes: ${args.project.do_notes || 'None provided.'}`,
				`Don't notes: ${args.project.dont_notes || 'None provided.'}`,
				`Target platform: ${PLATFORM_LABELS[args.review.platform]}`,
				`Draft caption:\n${args.review.caption}`,
				`Brand reference image count: ${args.assets.length}`,
				`Draft creative image attached: ${args.postImage && args.postImage.size > 0 ? 'yes' : 'no'}`,
				'Inspect every provided image and use concrete visual evidence in the review.'
			].join('\n\n')
		}
	];

	for (const [index, asset] of args.assets.entries()) {
		const dataUrl = await assetToDataUrl(args.bucket, asset);
		if (!dataUrl) continue;

		content.push({ type: 'input_text', text: `Brand reference image ${index + 1}: ${asset.file_name}` });
		content.push({ type: 'input_image', image_url: dataUrl, detail: REVIEW_IMAGE_DETAIL });
	}

	if (args.postImage && args.postImage.size > 0) {
		const bytes = new Uint8Array(await args.postImage.arrayBuffer());
		content.push({
			type: 'input_text',
			text: 'Draft creative image for the post. Inspect composition, text treatment, subject focus, and alignment with the brand references.'
		});
		content.push({
			type: 'input_image',
			image_url: `data:${args.postImage.type};base64,${bytesToBase64(bytes)}`,
			detail: REVIEW_IMAGE_DETAIL
		});
	}

	return content;
}
