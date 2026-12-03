# Batch size and epochs

A standalone Inkworks lesson about model training. The page shows 1,200 observations as 120 blocks, moves five-block batches through a model, and runs all 15 epochs.

The page has no build step or JavaScript package install. Three.js and its controls are included in `vendor\three`. Python 3 is only needed to serve the page and run the optional checks and recording tools.

## Run the page

From this folder, run:

```powershell
python serve.py 9081
```

Open [http://localhost:9081](http://localhost:9081) in a browser. Use `?layout=figure` for the figure layout.

## Install test and recording tools

```powershell
python -m pip install -r requirements.txt
python -m playwright install webkit
```

Run the smoke test:

```powershell
python tools\smoke.py --url http://localhost:9081/
```

## Record the walkthrough

With the page server still running:

```powershell
python tools\record.py walkthrough.mp4 --plan tools\clips\batch_epochs_figure.py --url "http://localhost:9081/?layout=figure"
```

The 30-second clip is 1920 × 1080 at 60 fps. Encoding uses `ffmpeg` from your PATH when available, or the `imageio-ffmpeg` package installed from `requirements.txt`.
