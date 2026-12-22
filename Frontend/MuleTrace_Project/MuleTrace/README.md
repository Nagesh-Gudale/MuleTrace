# MuleTrace | ChainRank-AML

An offline browser prototype for exploring suspected mule accounts, tracing transfer chains and reviewing risk scores. All transactions and scores are simulated.

## Run locally

Extract the entire ZIP and open **index.html** in Chrome or Edge. Keep the earth and offline folders alongside the HTML files. No server, npm packages, API keys or database are required. If animation is paused, choose Play.

## Try the investigation

1. From the command center, select the 360° view and switch between the two example chains.
2. Open [Transaction Flow](flow.html) and search for **TX-392401**. The transfer goes from Pune to Mumbai.
3. Select **Investigate ACC-3924** to inspect risk signals and linked accounts.
4. Open the [chain explorer](explorer.html) for account rankings, the watchlist and CSV export.

## 100-account simulation

The [40-second animation](simulation/Network.mp4) and [270 transfers](simulation/transfers.csv) are a separate example from the prototype slide. The dashboard uses its original two five-account cases. The animation tracks 50 senders, 30 relays, 15 collectors and 5 exits, then focuses on ACC-088.

To regenerate the simulation, use Python 3.10 or later with Pillow and FFmpeg with libx264 available on PATH. From this project folder run the following commands. They replace the bundled simulation video and CSV.

```sh
python -m pip install "Pillow>=10"
python simulation/render.py
```

## Scope

The application includes the HTML, CSS, JavaScript, textures and demo datasets. The proposed cloud services, trained fraud detection models and live bank connections are outside this browser prototype.

See README.txt for controls, earth/credits.txt for map assets, OFL.txt for Roboto and simulation/fonts/LICENSE.txt for DejaVu.
