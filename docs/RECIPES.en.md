# Recipes

Pick the player’s action first. Each folder is a complete, roughly one-minute story. The two versions share the same routes. Read one file with `phone-anything recipes typing --lang en` or copy the story and its pictures with `phone-anything init draft --recipe typing --lang en`. In a checkout replace phone-anything with `node bin/phone-anything.js`.

Use `phone-anything check draft --routes --read` after changing names, conditions or endings. Build with `phone-anything build draft` and open draft/dist/index.html. For a bilingual example, run `phone-anything check recipes/typing --routes` directly. See [syntax](FORMAT.en.md) and [app fields](../AGENTS.md).

For a longer story, borrow `## when read Director` from read-receipt and add a choice from remembered-lie. Match the room and reply names in conditions. Keep one title and start time. To continue after a reply, replace its `ending` action with a new event such as `## when said Away on business`. Move the ending action to the end of that event.

| ID | Title | When to use it | Apps | Mechanics |
|---|---|---|---|---|
| affection | Two seats | Route an invitation by hidden affection. | messages | stats, if, choice |
| battery | Last percent | Match a scripted battery drop to a reply deadline. | messages | battery, timeout |
| calendar-code | First day | Use a date on the calendar to unlock a note. | calendar, notes | code, clue, unlock, open |
| comment-war | Joint work | Start a fight in the comments under a photo. | insta | comments, open, choice |
| confession | Apology | Use a saved chatbot exchange as a confession. | ai | history, open |
| deleted-note | Exit interview | Hide a draft in Recently Deleted. | notes | deleted, open |
| free-text | Today’s special | Match keywords and catch every other typed answer. | messages | type, fallback |
| gallery | Reunion | Give each route its own gallery hint. | map, tweets | open, choice, ending |
| group-chat | Farewell party | Reveal a group chat after a private message. | messages | with, show, open |
| photo-code | Laundry day | Hide a passcode in a photograph. | photos, notes | code, clue, unlock, open |
| read-receipt | Sick day | Let opening an unread chat give you away. | messages | read, choice |
| remembered-lie | Business trip | Call back to a lie after a time jump. | messages | said, if, time |
| search-history | Empty hands | Let successive searches expose a lie. | browser | open, show |
| stage-message | Interview | Get a private message onstage, then return to the phone. | messages | scene, stand, in, choice |
| time-skip | Starting tomorrow | Jump from a promise to the morning after. | messages | time, choice |
| typing | Long answer | Show someone typing and let the reply vanish. | messages | typing, wait |
| voicemail | Empty house | Leave a written voicemail after a missed call. | phone | call, decline, show, voicemail, open |
| wrong-reply | Two Sams | Send a reply to the wrong person with the same name. | messages | in, choice |
