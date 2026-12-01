import { spawnSync } from "node:child_process"
import {
	cpSync,
	mkdtempSync,
	readdirSync,
	readFileSync,
	rmSync,
	statSync,
	writeFileSync,
} from "node:fs"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { fileURLToPath } from "node:url"
import { afterEach, describe, expect, it } from "vitest"

// Age signals spec, Testing: the patch runs against fixture copies of Bubblewrap 1.27.0's files.
const script = fileURLToPath(new URL("../../docs/android/age-signals/patch.mjs", import.meta.url))
const sources = fileURLToPath(new URL("../../docs/android/age-signals/", import.meta.url))
const fixture = fileURLToPath(new URL("./fixtures/bubblewrap-1.27.0/", import.meta.url))
const gradle = "app/build.gradle"
const launcher = "app/src/main/java/app/rookdex/LauncherActivity.java"
const copies = {
	"AgeSignalsCheck.java": "app/src/main/java/app/rookdex/AgeSignalsCheck.java",
	"AgeSignalsCheckTest.java": "app/src/test/java/app/rookdex/AgeSignalsCheckTest.java",
	// Gradle checks every library's SHA-256 against this file before any of its code runs.
	"verification-metadata.xml": "gradle/verification-metadata.xml",
}

const made: string[] = []
afterEach(() => {
	for (const dir of made.splice(0)) rmSync(dir, { recursive: true, force: true })
})

/** A temp copy of the fixture project, or an empty folder. */
function project(withFiles = true): string {
	const dir = mkdtempSync(join(tmpdir(), "age-signals-"))
	made.push(dir)
	if (withFiles) cpSync(fixture, dir, { recursive: true })
	return dir
}

function run(dir: string, ...args: string[]) {
	return spawnSync(process.execPath, [script, ...args], { cwd: dir, encoding: "utf8" })
}

const read = (dir: string, file: string) => readFileSync(join(dir, file), "utf8")

/** Every file under `dir` with its bytes, so a test can prove nothing changed. */
function snapshot(dir: string): Record<string, string> {
	const files: Record<string, string> = {}
	for (const name of readdirSync(dir, { recursive: true }) as string[]) {
		const path = join(dir, name)
		if (statSync(path).isFile()) files[name.replaceAll("\\", "/")] = readFileSync(path, "latin1")
	}
	return files
}

describe("age signals patch (age signals spec, Files)", () => {
	it("adds the library, the test setup, the launcher hooks, both classes and the checksums", () => {
		const dir = project()
		const result = run(dir)
		expect(result.status, result.stderr).toBe(0)

		const build = read(dir, gradle)
		expect(build).toContain(
			"        implementation 'com.google.androidbrowserhelper:androidbrowserhelper:2.7.4'\n" +
				"        implementation 'com.google.android.play:age-signals:0.0.6' // rookdex:age-signals\n" +
				"        testImplementation 'junit:junit:4.13.2' // rookdex:age-signals\n"
		)
		expect(build).toContain(
			"    testOptions { // rookdex:age-signals\n" +
				"        unitTests.returnDefaultValues = true\n" +
				"    }\n" +
				"    buildTypes {\n"
		)

		const java = read(dir, launcher)
		expect(java).toContain(
			"        super.onCreate(savedInstanceState);\n" +
				"        startAgeSignalsCheck(savedInstanceState); // rookdex:age-signals\n"
		)
		expect(java).toContain(
			"    protected boolean shouldLaunchImmediately() {\n        return false;\n"
		)
		expect(java).toContain("AgeSignalsCheck.forActivity(this, this::launchTwa)")
		// A launcher parked by Back closes on resume once another one has opened the web app.
		expect(java).toContain(
			"        if (ageSignalsCheck != null && ageSignalsCheck.onResume()) finish();\n"
		)
		expect(java).toContain("        if (ageSignalsCheck != null) ageSignalsCheck.onPause();\n")
		expect(java).toContain("        if (ageSignalsCheck != null) ageSignalsCheck.cancel();\n")
		// Home keeps the waiting launcher, so a fast re-tap resumes it instead of being closed by the
		// base class. The launch count covers a link opened meanwhile.
		expect(java).not.toContain("onUserLeaveHint")
		expect(java).not.toContain("onStop")
		// A launcher recreated while Play's consent screen is up must not ask for access again.
		expect(java).toContain(
			"    protected void onSaveInstanceState(Bundle outState) {\n" +
				"        super.onSaveInstanceState(outState);\n" +
				"        if (ageSignalsCheck != null && ageSignalsCheck.accessRequested()) {\n" +
				"            outState.putBoolean(AGE_SIGNALS_ACCESS_REQUESTED, true);\n"
		)
		expect(java).toContain(
			"            ageSignalsCheck.start(\n" +
				"                    savedInstanceState != null\n" +
				"                            && savedInstanceState.getBoolean(AGE_SIGNALS_ACCESS_REQUESTED));\n"
		)
		// Back during the check closes the app: Android 12-15 call onBackPressed, Android 16 with
		// target SDK 36 calls only the platform callback. Neither may park the launcher.
		expect(java).toContain(
			"    public void onBackPressed() {\n" +
				"        if (ageSignalsCheck != null) {\n" +
				"            finish();\n" +
				"            return;\n"
		)
		expect(java).toContain(
			"            if (Build.VERSION.SDK_INT >= 33) {\n" +
				"                getOnBackInvokedDispatcher().registerOnBackInvokedCallback(\n" +
				"                        android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::finish);\n"
		)
		// The fallback launch counts too, so a parked launcher can't open a second web app.
		expect(java).toContain(
			"            AgeSignalsCheck.recordLaunch();\n            launchTwa();\n"
		)
		// A link opened while the web app runs starts the launcher on top: no splash over the web app.
		expect(java).toContain("            if (isTaskRoot()) showAgeCheckSplash();\n")
		expect(java).toContain(
			"import com.google.androidbrowserhelper.trusted.LauncherActivityMetadata; // rookdex:age-signals\n"
		)

		for (const [source, target] of Object.entries(copies)) {
			expect(read(dir, target)).toBe(readFileSync(join(sources, source), "utf8"))
		}
	})

	it("changes nothing on a second run", () => {
		const dir = project()
		expect(run(dir).status).toBe(0)
		const once = snapshot(dir)
		const again = run(dir)
		expect(again.status, again.stderr).toBe(0)
		expect(snapshot(dir)).toEqual(once)
	})

	it("stops on a missing anchor in the last file and writes nothing", () => {
		const dir = project()
		const path = join(dir, launcher)
		writeFileSync(
			path,
			readFileSync(path, "utf8").replace("        super.onCreate(savedInstanceState);\n", "")
		)
		const before = snapshot(dir)
		const result = run(dir)
		expect(result.status).toBe(1)
		expect(result.stderr).toContain("LauncherActivity.java")
		expect(result.stderr).toContain("super.onCreate(savedInstanceState);")
		expect(snapshot(dir)).toEqual(before)
	})

	it("creates nothing in an empty folder", () => {
		const dir = project(false)
		const result = run(dir)
		expect(result.status).toBe(1)
		expect(result.stderr).toContain("rookdex-android")
		expect(readdirSync(dir)).toEqual([])
	})

	it("refuses another app's project", () => {
		const dir = project()
		const path = join(dir, gradle)
		writeFileSync(
			path,
			readFileSync(path, "utf8").replace(
				'applicationId "app.rookdex"',
				'applicationId "com.example"'
			)
		)
		const before = snapshot(dir)
		const result = run(dir)
		expect(result.status).toBe(1)
		expect(result.stderr).toContain('applicationId "app.rookdex"')
		expect(snapshot(dir)).toEqual(before)
	})

	it("refuses a partly patched file", () => {
		const dir = project()
		expect(run(dir).status).toBe(0)
		const path = join(dir, launcher)
		writeFileSync(
			path,
			readFileSync(path, "utf8").replace(
				"        startAgeSignalsCheck(savedInstanceState); // rookdex:age-signals\n",
				""
			)
		)
		const before = snapshot(dir)
		const result = run(dir)
		expect(result.status).toBe(1)
		expect(result.stderr).toContain("partly patched")
		expect(snapshot(dir)).toEqual(before)
	})

	it("keeps Windows line endings", () => {
		const dir = project()
		for (const file of [gradle, launcher]) {
			const path = join(dir, file)
			writeFileSync(path, readFileSync(path, "utf8").replaceAll("\n", "\r\n"))
		}
		expect(run(dir).status).toBe(0)
		for (const file of [gradle, launcher]) {
			const text = read(dir, file)
			expect(text).toContain("rookdex:age-signals\r\n")
			expect(text).not.toMatch(/[^\r]\n/)
		}
		const once = snapshot(dir)
		expect(run(dir).status).toBe(0)
		expect(snapshot(dir)).toEqual(once)
	})

	describe("--check", () => {
		it("fails on an unpatched project and writes nothing", () => {
			const dir = project()
			const before = snapshot(dir)
			const result = run(dir, "--check")
			expect(result.status).toBe(1)
			expect(result.stderr).toContain(launcher)
			expect(snapshot(dir)).toEqual(before)
		})

		it("passes on a patched project", () => {
			const dir = project()
			expect(run(dir).status).toBe(0)
			const result = run(dir, "--check")
			expect(result.status, result.stderr).toBe(0)
		})

		it("fails when a copied class is out of date", () => {
			const dir = project()
			expect(run(dir).status).toBe(0)
			const path = join(dir, copies["AgeSignalsCheck.java"])
			writeFileSync(path, `${readFileSync(path, "utf8")}// edited\n`)
			const result = run(dir, "--check")
			expect(result.status).toBe(1)
			expect(result.stderr).toContain(copies["AgeSignalsCheck.java"])
		})
	})
})
