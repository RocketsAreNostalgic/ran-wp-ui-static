import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

const repoRoot = path.resolve(import.meta.dirname, '..');
const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'wp-ui-static-consumer-'));

try {
	const packOut = execFileSync(
		'npm',
		['pack', '--pack-destination', tmpDir, '--ignore-scripts'],
		{ cwd: repoRoot, encoding: 'utf8' }
	).trim();
	const tgzName = packOut.split(/\r?\n/).pop().trim();
	const tgzPath = path.join(tmpDir, tgzName);
	assert.ok(fs.existsSync(tgzPath), `Expected packed tarball ${tgzPath}`);

	const consumerDir = path.join(tmpDir, 'consumer');
	fs.mkdirSync(path.join(consumerDir, 'node_modules', '@rocketsarenostalgic'), {
		recursive: true,
	});
	fs.mkdirSync(path.join(consumerDir, 'node_modules', '@wordpress'), {
		recursive: true,
	});

	const pkgDir = path.join(
		consumerDir,
		'node_modules',
		'@rocketsarenostalgic',
		'wp-ui-static'
	);
	fs.mkdirSync(pkgDir, { recursive: true });
	execFileSync('tar', ['-xzf', tgzPath, '--strip-components=1', '-C', pkgDir]);
	fs.symlinkSync(
		path.join(repoRoot, 'node_modules', '@wordpress', 'ui'),
		path.join(consumerDir, 'node_modules', '@wordpress', 'ui')
	);

	// 1. Verify published tarball contains only expected files
	const pkgFiles = fs.readdirSync(pkgDir).sort();
	assert.deepEqual(pkgFiles, [
		'LICENSE',
		'README.md',
		'cli.mjs',
		'extract.mjs',
		'package.json',
	]);

	// 2. Verify programmatic ESM export from installed package
	const imported = await import(
		path.join(pkgDir, 'extract.mjs')
	);
	const result = await imported.extract({
		uiRoot: path.join(consumerDir, 'node_modules', '@wordpress', 'ui'),
		prefix: 'consumer-wp-ui',
	});
	assert.ok(result.css.includes('.consumer-wp-ui-card{'));
	assert.equal(result.manifest.prefix, 'consumer-wp-ui');

	// 3. Verify executable CLI bin from installed package
	const outCss = path.join(consumerDir, 'static.css');
	const cliBin = path.join(pkgDir, 'cli.mjs');
	execFileSync(
		cliBin,
		['--prefix', 'consumer-wp-ui', '--out', outCss],
		{ cwd: consumerDir }
	);
	execFileSync(
		cliBin,
		['--prefix', 'consumer-wp-ui', '--out', outCss, '--check'],
		{ cwd: consumerDir }
	);
	assert.equal(fs.readFileSync(outCss, 'utf8'), result.css);

	process.stdout.write('Packed consumer verification passed.\n');
} finally {
	fs.rmSync(tmpDir, { recursive: true, force: true });
}
