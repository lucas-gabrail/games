# City Driver: Ultimate Chase

Version 7 (adds Larmania beside Canada, with its blue-white-green flag).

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

Larmania sits west of Canada (its flag is blue on top, white in the middle, and green
at the bottom). Drive east from Larmania to Canada to Germany by road. The Germany–France road is fenced off —
take the train from Rhein Bahnhof (W throttle, S brake/reverse, same speed both ways).
Between France and Australia there is a wide ocean — fly from Belleville Airport in
France to Sydney Airport in Australia. Press the TAKE OFF/LAND button (or L) at the
airport; the normal driving buttons fly the plane (W/S east/west, A/D altitude).
Both runways end at the ocean — if you reach the water without taking off, you lose.
Each country's police cars carry their own flag and still catch you during a chase.

Country forces: there are no wave chases any more. Each country stations 20 police
cars + 5 tanks patrolling its roads. They leave you alone unless you hit a car —
then you are spotted and get a 2-second warning before the chase. Police cars
and tanks cannot shoot — they only catch you by ramming you (-$25).

Bombers: two airplanes patrol each country overhead (yellow dots on the minimap).
During a chase, every 5 seconds a bomber in your country drops a bomb that can
blow up buildings near its target; outside a chase they never bomb. The car blasters cannot
hurt them — the only way to destroy a bomber is to go to Larmania, pick up the
air gun (orange pickup), and shoot it down with FRONT/REAR FIRE (G/F).

Chase package: only when a chase starts, an orange pickup spot appears in front of
the Canada Post Office. Pick the package up there and deliver it to the spot in front
of the Australian Post Office — dropping it off ends the chase and pays +$1000.
Defeating the country's entire military — all 20 police cars and 5 tanks — pays
+$500 total and gives you 2 minutes of peace there. Escaping across a border during a chase gives you 30 seconds in the next
country, after which that country's police start chasing you — and so on, country to
country. Countries you fled from stay on the lookout: re-entering one makes its police
recognize you and start chasing you immediately. Then another whole squad of 20 police cars + 5 tanks arrives, and the
cycle repeats. Crashing into a building at speed (or getting caught, which restores
every country to full strength) redeploys cleared forces sooner. If you lose (get caught), every
country's force is restored to the full 20 police cars + 5 tanks.
The garage also sells faster cars (Hawk GT-R $1500, Falcon Hypercar $2000, Vortex X
$5000). The Falcon's blasters do 2 damage per hit; the Vortex X's do 3 damage — enough
to one-shot police cars and tanks — and both fire faster and farther than the other cars. The original Copy game link button is for the hosted game; it is not needed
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
