// Compare Jest --json reports from two checkouts. Emit one result per failed assertion.
import { readFileSync } from "node:fs";
import { stripVTControlCharacters } from "node:util";
import path from "node:path";

const [prFile, prRoot, baseFile, baseRoot] = process.argv.slice(2);
if (!baseRoot) {
    throw new Error("Usage: node compare-jest.mjs PR.json PR_ROOT BASE.json BASE_ROOT");
}

function assertions(file, root) {
    const report = JSON.parse(readFileSync(file, "utf8"));
    return report.testResults.flatMap(suite =>
        suite.assertionResults.map(test => ({
            file: path.relative(root, suite.name),
            name: test.fullName,
            status: test.status,
            errors: test.failureMessages.map(message =>
                stripVTControlCharacters(message)
                    .split("\n")
                    .filter(line => !/^\s+at\s/.test(line))
                    .join("\n")
                    .replaceAll(root + "/", "")
                    .trim()
            )
        }))
    );
}

const key = test => JSON.stringify([test.file, test.name]);
const baseline = Map.groupBy(assertions(baseFile, baseRoot), key);
const results = assertions(prFile, prRoot)
    .filter(test => test.status === "failed")
    .map(test => {
        const matches = baseline.get(key(test)) ?? [];
        const base = matches.length === 1 ? matches[0] : undefined;
        let comparison = "unknown";
        if (base?.status === "passed") comparison = "passed-on-base";
        if (base?.status === "failed" && test.errors.some(Boolean)
            && JSON.stringify(test.errors) === JSON.stringify(base.errors)) {
            comparison = "same-failure";
        }
        return { file: test.file, name: test.name, comparison };
    });
process.stdout.write(JSON.stringify(results, null, 2) + "\n");
