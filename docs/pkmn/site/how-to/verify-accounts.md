# How to Verify Accounts

What to expect on the local stack from sign-in, admins, the allowlist and players. Starting the stack, the sign-ins, the reset and the numbered steps named here are in [How to Verify the Site](verify-the-site.md).

## Verification

- From a reset, after signing in as `admin` and as `blue`, step 3's query of home's file lists one session for each, `admin` with `admin` true, and the site's `user` holds a row for each with the same ID.
- Signed in as `red`, `POST /api/auth/sign-out` empties Red's sessions in home's file, and the old cookie, sent again, answers 401 at once.
- Signed in as `admin`, deleting a player at `/admin/players` removes their row here and their `user` and `account` rows in home's file.
- `curl -s -X POST -o /dev/null -w '%{http_code}' http://localhost:8080/internal/identities` prints `404`: the internal API answers only on home's `INTERNAL_PORT`, and there only with `HOME_INTERNAL_SECRET`.
- `http://localhost:5173/api/auth/dev/sign-in?username=admin` answers 404.
- Signed in as `leaf`, `/` shows "Waiting for an admin" and `/api/players` answers 403; after the admin presses Let in beside Leaf at `/admin/players`, a reload shows the feed, its series switch listing Series 3 and Series 1 and its posts Series 1's alone, since Leaf plays neither hidden series, and `/series/1` shows Series 1 without its Download, since Leaf is not one of its players.
- From a reset, signed in as `admin`, Let in beside Leaf at `/admin/players`, then Leaf ticked into Series 1's players and Save; signed in as `leaf`, `/` shows the feed with the header, and `/series/1` opens on Series 1 with its Download, no upload asked first, since its mid-series save is off. Removed from the allowlist again, Leaf's reload shows the waiting page and `GET /api/series` answers 403.
- Signed in as `admin`, inviting a Discord user ID at `/admin/players` lists them under Allowed as "Invited", and inviting it again says they are already a player; the invite can be ticked into Series 1, which is running, and Save keeps it, while unticking Red, who has a snapshot there, is refused; Delete beside the invite deletes it at one press. Delete beside Red asks "Confirm delete" and, pressed, takes Red off Series 1; step 3 finds no Red `user`, `save` or `snapshot` row, and step 4 nothing left under Red's `saves/` prefix, the game's zip still there. Step 3 shows the invite's `user` row allowed and a `discord` `account` row with that ID and no access token. A Discord sign-in itself is not driven locally.
- Signed in as `red`, `POST /api/games/<id>/item-maps` and `POST /api/admin/sweep` answer 403 "Admins only"; signed out, 401. `GET /api/admin/routes` as `admin` lists both as `admin`.
- With home's `DEV_SIGN_IN` unset and `npm run dev` restarted, `http://localhost:5173/api/auth/dev/sign-in?username=red` answers 404.
