# Website maintenance

This is the public GitHub Pages website source, separate from the Roku runtime
repository. Node.js 22 or later and Git are required; Node24 on macOS arm64 was
verified. Use the existing Node installation or an official supported release
from https://nodejs.org/ . No npm dependency install, credentials, new OS
permission, external asset download or app deployment is needed to build/tests.

1. Clone `https://github.com/razzo-lunare/roku-screensaver-sites.git` and open a
   terminal in that checkout. Edit `content/`, not generated `docs/`.
2. Maintain EARTH pages in `content/earth/site/`. Product-specific publisher,
   hosting/support facts, review mode and approval state belong in
   `content/earth/publication.json`. Animated Solar System has its own configuration.
   Record only confirmed facts; a website edit does not approve final policies.
3. When the app changes, deliberately copy its reviewed public notices and
   provenance into the corresponding `content/earth/` snapshots: image notices,
   asset provenance, EARTH notices, ISS orbit metadata and full software notices.
   Never copy runtime source, device logs, private configuration or app ZIPs.
   Replace `content/assets/earth-preview.jpg` only with a reviewed, privacy-safe
   native screenshot, and update the overview caption with version/date.
4. Run from this website checkout:

   ```sh
   npm run build
   npm test
   ```

   Checks include: static allowlist/links/fragments, complete credits,
   final-policy gate, current EARTH claims/links, independent product configuration.
   `npm run check:release` deliberately fails until final facts and approvals are
   actually recorded. Public review updates keep both products in review mode.
5. For optional local preview:

   ```sh
   python3 -m http.server 8088 --bind 127.0.0.1 --directory docs
   ```

   Open `http://127.0.0.1:8088/earth/`. Python3 is optional and uses its standard
   library only (verified macOS Python3.9). Stop the server with Control-C.
6. Review `git diff --check` and `git diff --stat`, then commit source plus
   generated `docs/`. An authorized normal push to main triggers the existing
   Pages deployment from `/docs`. Check the deployment action and public URLs.
   Failed validation must be fixed before pushing; retain the prior commit for
   recovery via a normal corrective/revert commit rather than rewriting history.

No tools were installed or upgraded for the October24 EARTH update. Do not alter
Pages visibility, domain, deployment settings or policy approval to bypass a check.

Animated Stars follows the same workflow in `content/animated-stars/`. Keep its
review configuration independent; copying confirmed publisher/support facts
does not approve its policies. Preserve complete notices and refresh the public
store-copy/provenance snapshots with app releases. Tests cover Stars policy
isolation, complete credits, exact current copy and all local links.


## Publishing one approved product

Animated Stars was approved independently on December 30, 2026 local, with
January 5, 2027 as its policy effective date. Its `website.mode` is `final` and
its public configuration records approval and the scope of asset/name/language
review. Other products retain their own review status.

1. Update only the approved product's content/configuration. Record the owner's
   explicit approval and effective date; retain complete notices and provenance.
2. Run `npm run build` and `npm test` from this checkout. The regular builder
   enforces all approval gates for every product set to `final`; other products
   may remain `review`. The all-product `npm run check:release` intentionally
   continues to fail until every product is approved. Do not change another
   product's review flags merely to pass that command.
3. Review `git diff --check` and the generated page changes. Commit source and
   generated `docs/` together, then use a normal push to the intended `main`.
4. Verify the Pages deployment for that commit and each changed public page.
   Approved Stars privacy/terms must show `Effective: 2027-01-05`, with no draft
   banner. Credits must include Snowy Village and the complete license notices.

No new tools, accounts, permissions, hosting settings or dependency installation
are required. Publishing these existing website URLs does not require editing
Roku Dashboard fields. Preserve a scheduled Roku release: such edits cancel it.
