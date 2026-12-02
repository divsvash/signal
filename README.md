# signal

A 3D visualiser that follows one packet from your laptop to a server and back. Scene 1 covers core network basics: DNS, TCP, TLS, the headers a packet picks up on the way, and what each box on the path actually does to it.

## What it does

- 17 steps, from "you press Enter" to "marked as delivered", with the real bytes at each point
- the camera glides to each hop as the packet moves; drag to orbit, pinch or scroll to zoom, and it follows again once you stop touching it
- every building opens: Look inside shows what that device does to the packet (the NAT table in your home router, hop routing at the ISP, TLS at the server), with the packet's actual layers at that point
- packet anatomy: the 31 byte message wrapped header by header (TCP, then IP, then Ethernet), and which fields change at every hop

## Run it

```
npm install
npm run dev
```

`npm run build` gives a static site in `dist/`. `npm run build:lib` builds the single-file ES bundle in `libdist/` that the embeddable version uses.

## Engineering and architecture

- three.js orthographic scene with one drawing style: baked white fills plus blue fat lines (Line2/LineMaterial) for every edge, no shadows
- buildings are parametric: small box/cylinder/prism helpers emit both the fill mesh and its edge lines into per-site groups, so a site is a list of primitives, not a model file
- steps are data, not code: each of the 17 stages declares its path, camera focus and zoom, visible packet layers, header chips and copy; `render()` maps a step onto scene state
- the camera is goal-following: a step sets a target and zoom, the frame loop eases towards them; any pointer input takes over, and 4 seconds of idle hands the camera back
- inside views and the anatomy view are DOM overlays over the canvas, generated from the same byte model as the scene (the message is "hi this is how a packet travels", 31 bytes; 71 with the IP header, 89 on the wire)
- on phones the layout collapses to one column, only the current step's labels are drawn (with collision culling), and the packet is scaled up so it stays visible

## Limits

- one scene so far; this is scene 1 of a planned series
- the bytes are real for this message, but the path is a model: one ISP, two backbone routers, one data centre
- everything runs client side, no backend
