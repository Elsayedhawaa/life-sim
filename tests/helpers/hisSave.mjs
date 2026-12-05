/* Tests that read his May 1998 save point at a file outside the repo. When that file is not on this machine the test is SKIPPED
   with a stated reason (stdout line "SKIPPED (artifact absent)"), not reported as a failure, so a red always means the game. */
import fs from 'node:fs';
export function readHisSave(path) {
  if (!fs.existsSync(path)) {
    console.log(`SKIPPED (artifact absent): ${path} is not on this machine. Set WL_SAVE or HIS_SAVE to a copy of his May 1998 save to run this test.`);
    process.exit(0);
  }
  return JSON.parse(fs.readFileSync(path, 'utf8'));
}

/* Same rule for any other save the test reads from outside the repo. */
export function readArtifactOrSkip(path, what = 'a save file') {
  if (!fs.existsSync(path)) {
    console.log(`SKIPPED (artifact absent): ${path} (${what}) is not on this machine.`);
    process.exit(0);
  }
  return JSON.parse(fs.readFileSync(path, 'utf8'));
}
