# City Driver: Ultimate Chase

Version 6 (adds Australia, the France–Australia flight, and the chase package run).

## Play offline

1. Extract the ZIP file to a folder. **Do not open the HTML file from inside the ZIP.**
2. Open index.html in a recent Chrome, Edge or Firefox browser.
3. Click ENTER CITY.

No installation, login, server, npm packages or internet connection is required for gameplay.

## Controls

- W / Up arrow: accelerate
- S / Down arrow: reverse
- A / Left arrow and D / Right arrow: steer
- Space: stop
- F: rear blaster
- G: front blaster
- V: switch cockpit/overhead view
- T: board/get off the train or plane at stations/airports
- L: take off / land the plane (in the air, the normal buttons fly it: W/S east-west, A/D altitude)
- P: pause/resume
- R: get unstuck

Drive east from Canada to Germany by road. The Germany–France road is fenced off —
take the train from Rhein Bahnhof (W throttle, S brake/reverse, same speed both ways).
Between France and Australia there is a wide ocean — fly from Belleville Airport in
France to Sydney Airport in Australia. Press the TAKE OFF/LAND button (or L) at the
airport; the normal driving buttons fly the plane (W/S east/west, A/D altitude).
Each country's police cars carry their own flag and still catch you during a chase.

Country forces: there are no wave chases any more. Each country stations 20 police
cars + 5 tanks patrolling its roads. When they spot you (entering the country, or
landing by train/plane), you get a 2-second warning before they chase. Police cars
and tanks cannot shoot — they only catch you by ramming you (-$25).

Chase package: only when a chase starts, an orange pickup spot appears in front of
the Canada Post Office. Pick the package up there and deliver it to the spot in front
of the Australian Post Office — dropping it off ends the chase and pays +$500.
Disabling all 25 vehicles in a country also pays +$500.
The garage also sells faster cars (Hawk GT-R $1500, Falcon Hypercar $2000, Vortex X
$5000). The original Copy game link button is for the hosted game; it is not needed
to play offline.

## Edit the game

Open the extracted folder in OpenCode, VS Code or another editor.
- index.html: game interface
- style.css: layout and styles
- countries.js: country data and flags
- cockpit.js: perspective city renderer, cockpit and mirror
- game.js: city, gameplay, traffic, missions, chase logic, rewards and controls

Based on the published source (Canada, Germany and France) with the train, flight,
Australia and chase-package additions described above.
