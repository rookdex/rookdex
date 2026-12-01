// Adds the Play age signals check to the Bubblewrap project in the current folder
// (docs/superpowers/specs/2026-12-01-play-age-signals-design.md). `bubblewrap update` wipes
// these edits, so this runs after every update, from `rookdex-android`:
//   node ..\rookdex\docs\android\age-signals\patch.mjs           apply (twice changes nothing)
//   node ..\rookdex\docs\android\age-signals\patch.mjs --check   write nothing, exit 1 if anything is missing
// Every anchor is found before anything is written, so a changed Bubblewrap template fails
// loudly instead of half-patching. Dev-only: never deployed.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const MARKER = "rookdex:age-signals"
const here = dirname(fileURLToPath(import.meta.url))
const gradle = "app/build.gradle"
const launcher = "app/src/main/java/app/rookdex/LauncherActivity.java"

const copies = [
	{ from: "AgeSignalsCheck.java", to: "app/src/main/java/app/rookdex/AgeSignalsCheck.java" },
	{
		from: "AgeSignalsCheckTest.java",
		to: "app/src/test/java/app/rookdex/AgeSignalsCheckTest.java",
	},
	// Gradle dependency verification: every library's SHA-256 is checked before any of its code
	// runs, the build plugins included. A new or changed library stops the build (runbook step 3).
	{ from: "verification-metadata.xml", to: "gradle/verification-metadata.xml" },
]

// Anchors are exact lines from Bubblewrap 1.27.0's template. Files are processed in this order.
const edits = [
	{
		file: gradle,
		blocks: [
			{
				anchor:
					"        implementation 'com.google.androidbrowserhelper:androidbrowserhelper:2.7.4'",
				where: "after",
				lines: [
					`        implementation 'com.google.android.play:age-signals:0.0.6' // ${MARKER}`,
					`        testImplementation 'junit:junit:4.13.2' // ${MARKER}`,
				],
			},
			{
				anchor: "    buildTypes {",
				where: "before",
				lines: [
					`    testOptions { // ${MARKER}`,
					"        unitTests.returnDefaultValues = true",
					"    }",
				],
			},
		],
	},
	{
		file: launcher,
		blocks: [
			{
				anchor: "import android.os.Bundle;",
				where: "after",
				lines: [
					`import android.widget.ImageView; // ${MARKER}`,
					`import com.google.androidbrowserhelper.trusted.LauncherActivityMetadata; // ${MARKER}`,
				],
			},
			{
				anchor: "        extends com.google.androidbrowserhelper.trusted.LauncherActivity {",
				where: "after",
				lines: [
					`    // ${MARKER} start: added by docs/android/age-signals/patch.mjs`,
					'    private static final String AGE_SIGNALS_ACCESS_REQUESTED = "app.rookdex.AGE_SIGNALS_ACCESS_REQUESTED";',
					"    private AgeSignalsCheck ageSignalsCheck;",
					"",
					"    @Override",
					"    protected boolean shouldLaunchImmediately() {",
					"        return false;",
					"    }",
					"",
					"    // Draws the splash at once, then asks Play. Done (or any failure) launches the web app.",
					"    private void startAgeSignalsCheck(Bundle savedInstanceState) {",
					"        if (isFinishing()) return;",
					"        try {",
					"            if (isTaskRoot()) showAgeCheckSplash();",
					"            ageSignalsCheck = AgeSignalsCheck.forActivity(this, this::launchTwa);",
					"            ageSignalsCheck.start(",
					"                    savedInstanceState != null",
					"                            && savedInstanceState.getBoolean(AGE_SIGNALS_ACCESS_REQUESTED));",
					"            if (Build.VERSION.SDK_INT >= 33) {",
					"                getOnBackInvokedDispatcher().registerOnBackInvokedCallback(",
					"                        android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::finish);",
					"            }",
					"        } catch (RuntimeException e) {",
					"            ageSignalsCheck = null;",
					"            AgeSignalsCheck.recordLaunch();",
					"            launchTwa();",
					"        }",
					"    }",
					"",
					"    // The base class only draws its splash inside launchTwa(); until then the window is see-through.",
					"    // Like the base class, only as the task root: a link opened over the web app gets no splash.",
					"    private void showAgeCheckSplash() {",
					"        LauncherActivityMetadata metadata = LauncherActivityMetadata.parse(this);",
					"        ImageView splash = new ImageView(this);",
					"        splash.setBackgroundColor(getColor(metadata.splashScreenBackgroundColorId));",
					"        if (metadata.splashImageDrawableId != 0) {",
					"            splash.setImageResource(metadata.splashImageDrawableId);",
					"        }",
					"        splash.setScaleType(getSplashImageScaleType());",
					"        setContentView(splash);",
					"    }",
					"",
					"    // Back on Android 12+ parks this launcher. If another one opened the web app since, close.",
					"    @Override",
					"    protected void onResume() {",
					"        super.onResume();",
					"        if (ageSignalsCheck != null && ageSignalsCheck.onResume()) finish();",
					"    }",
					"",
					"    @Override",
					"    protected void onPause() {",
					"        if (ageSignalsCheck != null) ageSignalsCheck.onPause();",
					"        super.onPause();",
					"    }",
					"",
					"    // A rotation under Play's consent screen recreates this launcher: never ask Play twice.",
					"    @Override",
					"    protected void onSaveInstanceState(Bundle outState) {",
					"        super.onSaveInstanceState(outState);",
					"        if (ageSignalsCheck != null && ageSignalsCheck.accessRequested()) {",
					"            outState.putBoolean(AGE_SIGNALS_ACCESS_REQUESTED, true);",
					"        }",
					"    }",
					"",
					"    // Back during the check closes the app, as before Android 12. Android 12 and newer would",
					"    // park this launcher instead, and a later link would make it open the web app twice.",
					"    // Android 12 to 15 call this; Android 16 with target SDK 36 calls only the callback above.",
					"    @Override",
					'    @SuppressWarnings("deprecation")',
					"    public void onBackPressed() {",
					"        if (ageSignalsCheck != null) {",
					"            finish();",
					"            return;",
					"        }",
					"        super.onBackPressed();",
					"    }",
					"",
					"    @Override",
					"    protected void onDestroy() {",
					"        if (ageSignalsCheck != null) ageSignalsCheck.cancel();",
					"        super.onDestroy();",
					"    }",
					`    // ${MARKER} end`,
				],
			},
			{
				anchor: "        super.onCreate(savedInstanceState);",
				where: "after",
				lines: [`        startAgeSignalsCheck(savedInstanceState); // ${MARKER}`],
			},
		],
	},
]

class Refusal extends Error {}

/** Line indexes where `line` sits. `plan` splits lines without their carriage returns. */
function find(lines, line) {
	return lines.flatMap((text, index) => (text === line ? [index] : []))
}

/** True when the block sits right next to its anchor. */
function hasBlock(lines, block) {
	const [at] = find(lines, block.anchor)
	if (at === undefined) return false
	const start = block.where === "after" ? at + 1 : at - block.lines.length
	return block.lines.every((line, offset) => lines[start + offset] === line)
}

/** The writes this run needs, in order, without touching the disk. */
function plan(target) {
	const gradlePath = join(target, gradle)
	if (!existsSync(gradlePath)) {
		throw new Refusal(`${gradle} not found. Run this from rookdex-android after bubblewrap update.`)
	}
	if (!readFileSync(gradlePath, "utf8").includes('applicationId "app.rookdex"')) {
		throw new Refusal(`${gradle} has no applicationId "app.rookdex". Wrong folder?`)
	}

	const writes = []
	for (const edit of edits) {
		const path = join(target, edit.file)
		if (!existsSync(path)) throw new Refusal(`${edit.file} not found.`)
		const original = readFileSync(path, "utf8")
		const eol = original.includes("\r\n") ? "\r\n" : "\n"
		const lines = original.split(/\r?\n/)
		const present = edit.blocks.filter((block) => hasBlock(lines, block)).length
		if (present === edit.blocks.length) continue
		if (present > 0 || original.includes(MARKER)) {
			throw new Refusal(
				`${edit.file} is partly patched. Run bubblewrap update again, then this script.`
			)
		}
		for (const block of edit.blocks) {
			const found = find(lines, block.anchor)
			if (found.length !== 1) {
				throw new Refusal(
					`${edit.file}: expected the line "${block.anchor.trim()}" once, found it ${found.length} times. ` +
						"Bubblewrap's template changed: update the anchors in patch.mjs. Nothing was written."
				)
			}
			lines.splice(block.where === "after" ? found[0] + 1 : found[0], 0, ...block.lines)
		}
		writes.push({ path, label: edit.file, data: lines.join(eol) })
	}

	for (const copy of copies) {
		const source = readFileSync(join(here, copy.from))
		const path = join(target, copy.to)
		if (existsSync(path) && readFileSync(path).equals(source)) continue
		writes.push({ path, label: copy.to, data: source })
	}
	return writes
}

function main(args) {
	const check = args.includes("--check")
	let writes
	try {
		writes = plan(process.cwd())
	} catch (error) {
		if (!(error instanceof Refusal)) throw error
		console.error(`patch.mjs: ${error.message}`)
		return 1
	}
	if (check) {
		for (const write of writes) console.error(`patch.mjs: missing or out of date: ${write.label}`)
		if (writes.length > 0) return 1
		console.log("patch.mjs: every age signals edit is in place.")
		return 0
	}
	for (const write of writes) {
		mkdirSync(dirname(write.path), { recursive: true })
		writeFileSync(write.path, write.data)
	}
	console.log(
		writes.length > 0
			? `patch.mjs: patched ${writes.map((write) => write.label).join(", ")}`
			: "patch.mjs: already patched, nothing to do."
	)
	return 0
}

process.exitCode = main(process.argv.slice(2))
