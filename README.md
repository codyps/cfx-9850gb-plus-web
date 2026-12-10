# CFX-9850GB Plus web emulator

A self-contained static build of the hcd62121 web UI for the Casio
CFX-9850GB Plus.

## Run

Serve this directory over HTTP so the page can fetch the WebAssembly module:

```sh
python -m http.server 8000
```

Then open <http://localhost:8000/>.  It starts as `CFX-9850GB Plus`.
