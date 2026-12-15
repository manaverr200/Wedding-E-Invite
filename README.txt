Dhriti & Gaurav | Enchanted Garden
=================================

Edit the invitation
-------------------
content/wedding.json holds names, grandparents, wording, story, event dates
and venues. Enter the wedding date as YYYY-MM-DD and the time as HH:MM IST.
Leave missing event details blank until confirmed. Each family's contacts
list uses international numbers such as +91 followed by the number.
The guest sees the WhatsApp buttons for the family they choose.

The original portrait is saved at assets/images/originals/cover-portrait.png.
The three matching WebP sizes are used on the opening cover. The proposal and
closing JPGs are the original photos. The optional music file goes at
assets/music/invitation.mp3 and plays after guests choose Open invitation.

Build and host
--------------
Double-click Build invitation.cmd on Windows or run these commands with Node.

  node tools/build.cjs
  node tools/check.cjs

Copy or deploy the entire dist folder. It contains the HTML, CSS, JavaScript,
fonts and images, plus the track when supplied. Serve it over HTTP or HTTPS
so browsers can load the local fonts as intended.

For Cloudflare Pages Git integration set the framework preset to None,
the build command to node tools/build.cjs and the output directory to dist.
Under Cloudflare build variables, set INVITATION_TOKEN to the existing
key in private/invite-token.txt. The local build reads that file directly.
Keep the source repository private. It contains addresses and phone numbers.

Guest links
-----------
Share the site root for wedding only. For all events, append /KEY to the
domain or append #KEY when opening the HTML file locally. Replace KEY with
the existing invitation key. The site removes the key from the address.
Anyone who receives the original all-events link can open that schedule.

