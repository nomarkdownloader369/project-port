<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.
<!-- LOVABLE:END -->

- Keep the supplied TanStack routes and external video hosting flow; preserve existing public URLs during UI changes.
- Store video submissions and moderation in Lovable Cloud with database-enforced roles; never make the first signup an administrator.
- Route individual approvals through the authenticated approveVideos server action and guarded database RPC; database triggers block direct publication and protect approver timestamps while retaining non-publishing moderator transitions.
- Parse embed submissions into a public HTTPS URL only; never render pasted HTML or scripts.
- Render external player documents without an app-added sandbox because supported hosts reject it; retain origin isolation, fixed permissions, and an original-player link.
- Keep shared status metadata in a browser-safe library rather than importing route modules from other routes.
- Store imported media as asset pointers and preserve the existing semantic dark/crimson design system.
- Render administration navigation only after the existing moderator role lookup succeeds; retain protected page and database checks because navigation visibility grants no privileges.
- Keep publishing in a single ordered form and watching in a player-first layout with browser-safe shared components; this prevents clutter and preserves external playback.
- The first administrator is granted only by a server function that matches a confirmed account email against the ADMIN_EMAIL secret; this avoids first-signup or client-side privilege grants.
- AI moderation analysis runs server-side via the AI Gateway and stores results in a moderator-only table; the AI only advises, humans decide.
- Defer role queries outside auth event callbacks and separate account readiness from role lookup; session locks must not block publishing.
- Keep editorial workspace styling in the shared stylesheet with scoped publishing, moderation, and watching selectors; presentation changes must not alter submission or moderation logic.
- Keep Up next unmounted until explicitly opened and reset it on video navigation; related videos remain visible without opening recommendations.
- Use the shared Thumbnail in profile and watching lists and unframed account/publishing sections; this keeps failed media contained and workspace presentation consistent.
- Use the shared Thumbnail component for browse cards and the homepage slider so failed images are removed while fixed 16:9 containers retain their size.
- Use a native horizontal scroll-snap track with separate image and caption areas for homepage trending cards so neighboring titles cannot overlap and touch scrolling remains accessible.
- Keep Google sign-in on the managed Lovable helper with surfaced failures and a Google-specific Button variant; provider branding must not alter the site's palette.

- Keep AI Studio browser-only inside the existing admin dashboard, mounted only after the existing role lookup confirms admin; moderators retain moderation without Studio access.
- Compose AI Chat with AI Elements and temporary component-local messages; no model calls or persistence are connected until requested.
- Keep CloudFam access in admin-checked authenticated server functions using server-only fixed GET /files, /file/info, and /video/info calls with CLOUDFAM_API_KEY; validate identity before player discovery and return no provider errors or credentials, so read-only preparation cannot mutate files or publish videos.
- Keep Monitoring settings and check feedback component-local inside AI Studio; disconnected checks never alter video visibility or deletion state, preventing preview controls from performing real actions.
- Keep Automation state and history component-local inside AI Studio; visibility-mode enabling requires confirmation and preview checks only log blocked execution, so no scheduling or content mutations occur.

- Keep preparation in admin-only RPC-backed JSONB drafts with atomic claim/save/submit, optimistic versions, and append-only translations; this prevents races, duplicates, and manual-edit loss.
- Generate preparation text through the supported Gateway SDK in the existing server-only Gateway module; moderation analysis remains unchanged and no second credential configuration is introduced.
- Preserve unknown source quality using an additive enum value instead of inheriting the legacy resolution default; filename metadata does not verify resolution.
