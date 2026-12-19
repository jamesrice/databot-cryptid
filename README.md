# DATABOT Cryptid

An interactive, real-time 3D multi-sensor STEM demonstrator built for **[databot.us.com](https://databot.us.com)** — pairing a tactile alpine **Yeti / Bigfoot** companion with **databot™ 2.0 / V3** over **Web Bluetooth (BLE)**, plus webcam hand-tracking, voice/breath audio, and mouse/touch petting.

---

## Home Position & Axes of Motion

Hold **databot** flat in your hand with the **power port pointed back toward your body** (matching the `X / Y` axes printed on the case):

- **Tilt Left / Right (`X`-axis roll)** → The Cryptid leans and tilts its head left and right in real time.
- **Tilt Nose Up / Down (`Y`-axis pitch)** → The Cryptid tilts its head up and down and follows your orientation.
- **Spin (`Z`-axis gyro)** → Triggers a full **360° Pirouette** with centrifugal fur flare and snow vortex.

---

## 10 Multi-Sensor Interactions

| Sensor (V3 BLE Key) | Interaction | How to Demonstrate |
| --- | --- | --- |
| **Accelerometer X/Y** (`accl`) | **Home Position Head Tilt & Gaze** | Hold power port toward your body; tilt left/right (X) or up/down (Y) |
| **CO₂ / Sound** (`co2`, `sound`) | **Startled Wide-Eyed Recoil** | Breathe heavily onto databot or clap loudly |
| **Ambient Light** (`ambLight`) | **Day ↔ Night Environment** | Cover the sensor for alpine twilight or shine a flashlight for midday sun |
| **Humidity** (`hum`) | **Snowfall Blizzard** | Breathe warm humid air across databot to intensify the snowfall |
| **Air Pressure Drop** (`airPres`) | **Hop Up** | Gently toss or lift databot upward (air pressure decreases) |
| **Air Pressure Rise** (`airPres`) | **Duck Down** | Swoop databot downward (air pressure increases) |
| **Temperature** (`temp1` / `Ptemp`) | **Heavy Perspiration & Warmth** | Warm the sensor to brighten sunlight and trigger 3D brow sweat beads |
| **Gyroscope** (`gyro`) | **360° Pirouette** | Spin databot in your hand for a full twirl |
| **Magnetometer** (`magneto`) | **Aurora Borealis** | Bring a magnet near databot to unfurl northern lights across the sky |
| **UVa Light** (`UV`) | **Neon Green Fluorescent Glow** | Shine a UV flashlight or step into sunlight to make his fur glow `#39ff14` |
| **RGB Color Sensor** (`rgbLight`) | **Live RGB Fur Color** | Hold colored cards or LEDs over the sensor to tint his coat live |
| **Hand Proximity (ToF)** (`Ldist`) | **3D Fur Petting & Calm** | Hover your palm within 55 cm over the ToF sensor to visibly stroke & comb his fur (tilt X/Y to aim) |

> **No hardware handy?** Open **Sensors → DATABOT → Virtual Simulator** to test every sensor with sliders and one-click cues (`Hop`, `Duck`, `Spin`, `Recoil`, `Aurora`, `UVa`, `RGB`, `Sweat`).

---

## Classroom Presets

Switch between curated presets in the **Sensors → DATABOT** panel to spotlight specific STEM topics:

- **Axes & Sky** — X/Y tilt, CO₂ recoil, daylight, snowfall, gyro spin, Aurora, and boop
- **Hop & Spin** — X/Y tilt, barometric pressure Hop & Duck, 360° Pirouette, recoil, and boop
- **Weather & Heat** — Ambient light, humidity snowfall, temperature perspiration, and Aurora
- **UV & RGB** — UVa neon-green glow, live RGB fur color, ambient light, and Aurora
- **All Sensors** — Full showcase with all multi-sensor bindings active simultaneously

---

## Local Development

```bash
npm install
npm run dev
```

### Verification & Build

```bash
npm test
npm run lint
npm run build
```

---

## Deploying & Embedding on `databot.us.com`

This project builds as a 100% static Vite bundle (`dist/`) configured for **Cloudflare Workers Static Assets** via [`wrangler.jsonc`](./wrangler.jsonc) and [`public/_headers`](./public/_headers) for both standalone subdomain hosting (`cryptid.databot.us.com`) and embedded iframe usage.

### Deploy to Cloudflare Workers
- **One-command deploy**: `npm run deploy:cloudflare` (`npm run build && npx wrangler deploy`)
- **Cloudflare Git Integration**: Connect this repo in Cloudflare Dashboard → **Workers & Pages** → Build command `npm run build`, Deploy command `npx wrangler deploy`
- **HTTPS required**: Web Bluetooth (`navigator.bluetooth`), webcam, and microphone require a secure HTTPS origin.

### Embed in `databot.us.com`

```html
<iframe
  src="https://cryptid.databot.us.com"
  title="DATABOT Cryptid Multi-Sensor Demo"
  allow="bluetooth; camera; microphone; autoplay"
  style="width: 100%; height: 720px; border: 0; border-radius: 16px;"
  loading="lazy"
></iframe>
```

> **Browser note**: Web Bluetooth is supported in Chrome, Edge, and Opera on desktop and Android. On Safari / iOS, users can explore with touch, webcam, voice, or the built-in **Virtual Simulator** (or connect via the Bluefy Web BLE browser on iOS).
