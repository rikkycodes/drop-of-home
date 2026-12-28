# Try Drop of Home on your Mac
See [Engineering handoff](docs/ENGINEERING.md) for measured results and [Security](SECURITY.md) for the hosted cookie and reviewer changes.

See [Matching and donor dashboard](MATCHING.md) for the new opt-in workflow, profile recovery and confirmed units. This supersedes older descriptions of link-only matching.
See [Urgent requests](URGENT.md) for WhatsApp sharing, response tracking and limitations.


Open this folder in VS Code. In Terminal run the following from the folder containing this file.

```bash
python3 -m http.server 8098 --bind 127.0.0.1 --directory connected
```

Open http://127.0.0.1:8098/ in your browser. Press Control+C in Terminal to stop the server. No Docker or Netlify deployment is required.

## Walkthrough

1. Choose Kolkata. Mark the suggested call as “No answer” without calling. A different centre should appear. Scroll down to edit a previous result. Clear all call results to reset the tab.
2. Open Donate, choose a city and select Plan a call. Add to calendar downloads a reminder for tomorrow. Import the file in your calendar if you want the reminder. This does not book a visit.
3. Try the family call list with the sample. Private call results stay in this tab and are separate from shared lists.

The contact list is partial. Some lines are hospital switchboards. Ask for the blood centre and confirm availability directly. There is no live inventory feed. This is not an emergency response service.

The connected build uses the existing hosted backend for shared lists and demo accounts. Some account operations may require the hosted origin. Use fictional information in the simulator. Do not add patient details or call real centres for demo testing.

The editable interface is in cloud/ui. See cloud/README.md for the connected build procedure. The older Docker app is separate.

## Help from a friend

Choose a city and select **Ask someone to help**. The link opens a call list for that city. Recipients can copy an outcome back into the chat where they received the link. The app never sends a message automatically. Use a test tab on this computer for localhost links. Sharing across devices requires a reachable deployment of this build. The previous public build cannot open these links.

Anyone with the link can read its city and optional blood group and component. The two-hour timer is a display limit, not revocation. Details remain encoded in the URL. The links carry no patient identifiers, verified stock or appointment confirmation.
