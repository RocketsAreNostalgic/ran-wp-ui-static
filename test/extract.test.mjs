import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import { extract } from '../extract.mjs';

const uiRoot = 'node_modules/@wordpress/ui';
const { css, manifest } = await extract({ uiRoot, prefix: 'demo-wp-ui' });

test('the manifest records the installed @wordpress/ui version and package header', () => {
	const { version } = JSON.parse(
		fs.readFileSync(`${uiRoot}/package.json`, 'utf8')
	);
	assert.equal(manifest.source.package, '@wordpress/ui');
	assert.equal(manifest.source.version, version);
	assert.match(
		css,
		new RegExp(
			`from @wordpress/ui ${version} by @rocketsarenostalgic/wp-ui-static\\.`
		)
	);
});

test('class names follow the Gutenberg component convention', () => {
	assert.doesNotMatch(css, /[0-9a-f]{16}__/, 'a hashed class leaked');
	const classes = new Set(css.match(/\.[a-z_][\w-]*/g) ?? []);
	for (const selector of classes) {
		const name = selector.slice(1);
		const owned = name.startsWith(`${manifest.prefix}-`);
		const state = /^(?:is|has)-[a-z0-9-]+$/.test(name);
		assert.ok(owned || state, `Unexpected class ${selector}`);
		assert.match(
			name,
			/^[a-z][a-z0-9-]*(?:__[a-z0-9-]+)?$/,
			`${selector} is not lowercase-hyphen block__element`
		);
	}
	for (const found of css.matchAll(/(.)\.((?:is|has)-[a-z0-9-]+)/g)) {
		assert.ok(
			/[a-z0-9]/.test(found[1]),
			`State .${found[2]} must compound onto a block class`
		);
	}
});

test('every manifest class and custom property exists in the stylesheet', () => {
	for (const entry of Object.values(manifest.components)) {
		assert.ok(css.includes(`.${entry.block}`), entry.block);
		for (const element of entry.elements) {
			const expected =
				entry.block.endsWith(element) &&
				entry.elements.length === 1 &&
				entry.block === `${manifest.prefix}-${element}`
					? `.${entry.block}`
					: `.${entry.block}__${element}`;
			assert.ok(css.includes(expected), expected);
		}
		for (const state of entry.states) {
			assert.ok(css.includes(`.${entry.block}.${state}`), state);
		}
		for (const modifier of entry.modifiers) {
			assert.ok(css.includes(`.${entry.block}--${modifier}`), modifier);
		}
		for (const property of entry.properties) {
			assert.match(property, /^--[a-z][a-z0-9-]*$/);
			assert.ok(css.includes(`${property}:`), property);
		}
	}
});

test('the upstream prefix produces the same stylesheet apart from the namespace', async () => {
	const upstream = await extract({ uiRoot, prefix: 'wp-ui' });
	assert.equal(
		upstream.css
			.replaceAll('.wp-ui-', '.demo-wp-ui-')
			.replaceAll('animation:wp-ui-', 'animation:demo-wp-ui-')
			.replaceAll('@keyframes wp-ui-', '@keyframes demo-wp-ui-'),
		css
	);
});

test('Card, Notice, Link, Button, and ValidityIndicator match mounted @wordpress/ui contracts', () => {
	assert.deepEqual(manifest.components.card.elements, [
		'content',
		'fullbleed',
		'header',
	]);
	assert.deepEqual(manifest.components.notice.states, [
		'is-error',
		'is-info',
		'is-success',
		'is-warning',
	]);
	assert.deepEqual(manifest.components.link.states, [
		'is-brand',
		'is-neutral',
		'is-unstyled',
	]);
	assert.ok(
		manifest.components['outset-ring'].modifiers.includes(
			'focus-except-active'
		)
	);
	assert.deepEqual(manifest.components['validity-indicator'].states, [
		'is-invalid',
		'is-valid',
	]);
	assert.ok(css.includes('@keyframes demo-wp-ui-validity-indicator-jump{'));
	assert.doesNotMatch(css, /politeness|spoken-message|notice-list/);

	const bridge = '[data-disabled],:disabled,[aria-disabled=true]';
	assert.deepEqual(manifest.components.button.bridge, {
		'[data-disabled]': [':disabled', '[aria-disabled=true]'],
	});
	assert.equal(
		css.replaceAll(`:is(${bridge})`, '').includes('data-disabled'),
		false
	);
	assert.ok(!Object.keys(manifest.components).includes('spinner'));
});

test('only limits the output to the named components, in the usual order', async () => {
	const card = await extract({
		uiRoot,
		prefix: 'demo-wp-ui',
		only: ['card', 'box-sizing'],
	});
	assert.deepEqual(Object.keys(card.manifest.components), [
		'box-sizing',
		'card',
	]);
	assert.deepEqual(
		card.manifest.components.card,
		manifest.components.card
	);
	assert.ok(css.startsWith(card.css), 'the pieces match the full output');
	assert.doesNotMatch(card.css, /demo-wp-ui-(?!card|box-sizing)/);

	const every = Object.keys(manifest.components);
	const all = await extract({ uiRoot, prefix: 'demo-wp-ui', only: every });
	assert.equal(all.css, css);

	for (const only of [['card', 'dialog'], [''], []]) {
		await assert.rejects(
			extract({ uiRoot, prefix: 'demo-wp-ui', only }),
			/Unknown or missing component/
		);
	}
});

test('CLI --only writes and checks the named components', () => {
	const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-ui-static-only-'));
	try {
		const outCss = path.join(tmpDir, 'out.css');
		const args = ['cli.mjs', '--only', 'box-sizing, card', '--out', outCss];
		execFileSync(process.execPath, args);
		assert.match(fs.readFileSync(outCss, 'utf8'), /\.wp-ui-card\{/);
		assert.doesNotMatch(fs.readFileSync(outCss, 'utf8'), /wp-ui-button/);
		execFileSync(process.execPath, [...args, '--check']);
		assert.throws(() =>
			execFileSync(
				process.execPath,
				['cli.mjs', '--out', outCss, '--check'],
				{ stdio: 'pipe' }
			)
		);
	} finally {
		fs.rmSync(tmpDir, { recursive: true, force: true });
	}
});

test('CLI writes CSS + JSON manifest, passes --check, and rejects drift and unknown flags', () => {
	const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-ui-static-test-'));
	try {
		const outCss = path.join(tmpDir, 'out.css');
		const outJson = path.join(tmpDir, 'out.json');
		execFileSync(process.execPath, [
			'cli.mjs',
			'--prefix',
			'demo-wp-ui',
			'--out',
			outCss,
		]);
		assert.equal(fs.readFileSync(outCss, 'utf8'), css);
		assert.deepEqual(
			JSON.parse(fs.readFileSync(outJson, 'utf8')),
			manifest
		);

		execFileSync(process.execPath, [
			'cli.mjs',
			'--prefix',
			'demo-wp-ui',
			'--out',
			outCss,
			'--check',
		]);

		fs.writeFileSync(outCss, `${css}/* drift */\n`);
		assert.throws(() =>
			execFileSync(
				process.execPath,
				['cli.mjs', '--prefix', 'demo-wp-ui', '--out', outCss, '--check'],
				{ stdio: 'pipe' }
			)
		);

		assert.throws(() =>
			execFileSync(process.execPath, ['cli.mjs', '--chek'], {
				stdio: 'pipe',
			})
		);
	} finally {
		fs.rmSync(tmpDir, { recursive: true, force: true });
	}
});
