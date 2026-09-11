# Mohd Nadeem Portfolio

Live site: https://mohdnadeem8755.github.io/
Content editor: https://mohdnadeem8755.github.io/manage.html

## Future updates

Use Manage portfolio in the website footer. Select Projects, Certificates, Skills, Videos, Documents, Updates, or Resume. Add or edit content and save it to your browser draft. You can upload PDF/image documents and MP4/WebM videos (20 MB per file; 50 MB total per draft). For larger videos use a hosted HTTPS link.

Publishing uses the SAME repository and main branch. Create a fine-grained GitHub token owned by MohdNadeem8755, select ONLY mohdnadeem8755.github.io, grant Contents read/write, and choose an expiration. Paste it in the editor only when publishing. The editor sends it exclusively to api.github.com; it is never saved in IndexedDB, localStorage, exports or repository files. Never commit a token.

Review the draft, confirm public publishing, and select Publish to my website. Changes are committed atomically with non-force branch updates and a conflict check against the original content. GitHub Pages deploys the commit. The editor links to Actions for deployment status; a successful commit is not reported as a completed deployment.

Drafts are device/browser-specific. Download a backup to recover them elsewhere. Anyone may load the editor, but only the repository owner's authorized token can publish. There is no fake client-side password protection. Removing a content entry hides it on the website after publishing but does not erase file history from GitHub.

## Modules

content.json stores editable entries and the active resume path. content.js validates and renders them. manager.js provides editing and file handling, draft-store.js persists drafts in IndexedDB, github-publish.js publishes through GitHub's Git Database REST API. Original profile and featured project modules are retained. The editor manages new/ongoing projects and all certificates and skill groups; existing featured-project design is in projects.js and main.js.

GeneVISTA is marked in progress and described as a research project, not a completed clinical system. Certificate links open the supplied LinkedIn posts. Where exact course names, issuers or dates could not be verified, labels are general and dates are omitted. The video section is ready for content; no demonstration video was supplied.

## Validation

JavaScript syntax checks, content/link validation, HTML escaping, mock API publication, owner/token rejection, concurrent-change prevention, and browser checks for draft persistence and PDF upload passed. Actual token-based publication requires the owner to authorize a token; initial deployment is performed through the signed-in GitHub web interface.
