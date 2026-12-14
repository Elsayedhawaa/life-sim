# Rolling the bundle back

The page loads its bundle same-origin from GitHub Pages:

    <script src="dist/world-life.bundle.js?v=<sha1>"></script>

Every build copies the bundle already in the repo to `dist/world-life.bundle.prev.js`
before it rebuilds and commits both, so the previous bundle is always one file away.

## Steps

1. Read the prev bundle's sha1 from `dist/world-life.bundle.prev.js` on main. That sha1
   is the `?v=` value.

2. Open `https://github.com/Elsayedhawaa/life-sim/edit/main/index.html` and change the one
   script line from

       <script src="dist/world-life.bundle.js?v=<live sha1>"></script>

   to

       <script src="dist/world-life.bundle.prev.js?v=<prev sha1>"></script>

   Commit directly to main. One line, one commit, no build.

3. Wait 45 to 60 seconds for Pages, then cold-fetch
   `https://elsayedhawaa.github.io/life-sim/dist/world-life.bundle.prev.js?v=<prev sha1>`
   and check three things: status 200, the exact byte count, and the sha1 of the body.

   **The byte count is the check that catches a soft failure.** A hosting error page is a
   couple of hundred bytes and can still arrive with a 200, so a status check alone will
   lie to you.

4. Fetch `https://elsayedhawaa.github.io/life-sim/` and confirm the served page's script
   tag names the prev path with that `?v=`.

5. Load the page at phone width and read what actually renders: the block, its flats, the
   tabs. **That is the only proof the game works.** The script tag being right proves
   nothing on its own.

6. Then fix the code and dispatch a normal build. That build copies the rolled-back bundle
   into `prev`, so `prev` always means "the one before the current one".

## If both the live bundle and the prev bundle are bad

The same-origin pin means a bad build can only be undone by committing the older dist
back, so if both the live bundle and the prev bundle are bad, check out `dist/` from the
last known-good commit and commit that. Do not dispatch another build on top of a broken
one: a new build overwrites `prev` and you lose the last good bytes.
