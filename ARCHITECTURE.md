# Architecture

The repository separates the userscript into layers:

```text
Warhammer TV source
        |
        v
src/api/{client,catalog,series,normalize}.js
        |
        v
src/state + src/storage-compatible local list adapter
        |
        v
src/features and src/router
        |
        v
src/components and src/views
        |
        v
dist/WarhammerTV-Redux.user.js
```

`src/main.js` only creates the application and starts it: on the player page at once, before the site makes
its player, and on every other page when its content is there. `src/views/app/index.js` owns composition
and lifecycle; the parts it composes live beside it, with owner-private parts under
`src/views/app/_components/`. API modules return normalized title records. Components receive records and state
helpers. Storage functions keep the existing `whtv-better-ui` key for compatibility and match legacy records by
URL or stable identity before using a new ID.

Series requests remain isolated from the catalog request. The series service reads the site's series
data route, limits concurrency to two requests with a 200 ms gap, uses a 12-second timeout, caches
counts for six hours, and reports a failed series without clearing the catalog. A series page
already embeds its own list, so the service reads that and sends no request for it. A season the
site answers with "Season not found" does not make a list incomplete; any other failed season does.

A collection's own page is the only source of its parts and its order, so the learned catalog stores
both with each video (`part`, `position`). When fewer videos have a position than
the collection counts, the service reads the collection's page once more. A new video that only the
homepage lists so far does not cause that read; it stands under More Videos until the count expires.
`src/features/collection-parts.js` divides the videos into those parts and decides which part is a
story: one where at least half of the titles start with an episode number.

`src/router/routes.js` names the places a viewer can be in and the address of each. The bare address is
Home. Collections are All Videos narrowed to its collections, so they share the `catalog` mode. A search
typed on Home keeps the `home` mode and is shown as a search of All Videos (`shownMode`).

`src/router/router.js` numbers each step it adds to the browser history. When the viewer leaves a page,
it keeps the filters and scroll position under that number (`stepSnapshots`), and Back and Forward
restore them. They are kept in memory, so they end when the page reloads or its path changes. The place
also holds the first card on screen (`scroll-place.js`), because the browser can remember another height
for the undrawn cards above it, and the scroll position alone would then lead to another place.

The site gives this app no position within a video. `src/features/continue-watching.js` therefore works
from watched marks and from `opened`, the last 50 videos opened from the app, which the local list
adapter stores beside the saved and watched lists. An export leaves `opened` out.

On the player page the app does not mount. `src/views/app/player-menu.js` adds Speed and Quality to the
control bar of the site's own player, from the router's `startPlayerMenu` until `stopPlayerMenu`. The site
replaces its whole page while it starts and makes a new player for each video, so the module watches the
document and adds the menus to every player it finds. The site can keep the player and drop our styles, so the
module puts them back. It chooses only among the versions that player lists, through its public functions. A
version the player rules out leaves the menu. A player without those functions stays as the site made it. Two
private parts of the player are used as well, to drop the video it has already loaded. Without them the player
first plays up to half a minute in the old version, so a choice seems to do nothing.
`src/features/playback.js` decides which versions to offer, and which one stands for a choice made on
another video. The site's own buttons fill a control bar narrower than 1100 pixels, so there the two menus
stand in a row above it.

A click on a video loads the player as a new page, which takes the site a few seconds.
`src/views/app/loading-screen.js` covers that wait. It draws the screen over the catalog at the click and hands
the video over in the session storage (`src/storage/opening-video.js`). On the player page it draws the screen
again as soon as there is a body, and its animations go on from the time of the click. On both pages it stands in
a shadow root, where the site's styles do not reach it: one of them keeps every picture as narrow as its parent.
On the player page that root is the body's own, because the site's framework (React 18) compares the page with its
own when it starts and builds all of it anew when it finds another element in it.

The server of the pictures does not let a page read them, so the catalog cannot hand the artwork over as data. The
player page takes it from the browser's own store of pictures. The server allows a browser to keep a picture for a
day, and sends most pictures as already days old, so Firefox holds each copy for expired from the start and asks the
server about it on every new page. On the player page it holds that question back until the page has been read,
because it counts the picture server as a tracker, and the screen stood without its artwork for a third of a second.
The server keeps a picture apart under each query and sends it as new under one it has not seen. So the catalog
fetches the artwork just after the click under a query of the half day of the click, and the player page uses that
copy when the browser has it ready. That is one more download of a picture per video and half day. The request starts
a moment after the click, because Firefox drops the requests of a page as a click starts to leave it.

A view transition between the two pages, which keeps the catalog's last frame on screen, was tried and taken out: the
frame stands still, and the owner saw it stay for seconds.

The site's framework reloads the page when a request for one of its own scripts fails, and Firefox drops those
requests too. A click within a second or two of the catalog's start therefore ended in a reload of the catalog, not
in the player. While the screen covers the catalog it refuses a reload that a script asks for.

In the same moment the whole page element can go out of the document, and the catalog and the screen with it: the
window then stood white until the next page came. That happened on a click in the first second after Back had brought
the catalog, and on Back in the first second of the player page. `src/features/page-keeper.js` watches the document
on both pages and puts the page element back before the next frame, and the screen opens again in it. The site's own
scripts no longer hold a page that was put back, so the screen's Back button reloads the catalog then. It also
reloads it when the page element goes within three seconds of that button, which stops the site's requests too.

A manager that fetches the userscript after the page has begun, as Violentmonkey does by default, can start it after
the player page's first frame. That frame then shows the page without the screen.

The screen leaves when the player has a picture or an error. It also leaves four seconds after a player appears
without either, as when the browser blocks autoplay, and twelve seconds after the page starts without a player.

Three caches live only as long as the page and must stay correct when their source changes:
`src/utils/url.js` keeps each parsed link, `src/state/catalog.js` keeps the links of each video
record, which a merge replaces, and `src/state/store.js` keeps an index per saved or watched list,
which it checks against the list because callers change lists in place.

CSS is kept in `src/styles/` and concatenated by `scripts/build.mjs`. The output starts with the
userscript metadata block so it can be installed directly.
