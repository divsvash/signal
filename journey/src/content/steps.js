/**
 * The seven stops of the journey. Each step is either fixed text or a function of
 * the current generation, so the card can say the same thing in 2G words and 5G words.
 * body: one paragraph. hdr: the key/value rows under it.
 */
import { MESSAGE, MESSAGE_BYTES } from '../lib/text.js';

export const STEPS = [
    {
        title: 'The message becomes bits',
        body: () => `"${MESSAGE}" is ${MESSAGE_BYTES} bytes. The app hands those bytes to the phone's radio stack, which wraps them in headers and lines up frames ready for the air.`,
        hdr: (g) => [['payload', `${MESSAGE_BYTES} bytes`], ['air interface', g.air], ['channel', g.bw]]
    },
    {
        title: 'Bits ride a radio wave',
        body: (g, gen) => [
            'Analog: the radio copies your voice straight onto a carrier wave. Nothing becomes numbers, so there are no bits here to carry a text message.',
            'The bits become GMSK symbols, one bit per symbol, 270.8 kbit/s inside a 200 kHz channel. Your frames go out in one of eight timeslots.',
            'Bits are spread across the whole 5 MHz channel with your own code, then shaped as QPSK. Everyone shares the same frequencies at the same time.',
            'Bits are mapped onto QAM symbols, up to 6 bits each, carried on hundreds of 15 kHz subcarriers across a 20 MHz channel.',
            'The same OFDMA idea with much wider channels: up to 100 MHz below 6 GHz, 400 MHz in mmWave, and up to 8 bits per symbol.',
            'OFDM subcarriers in an unlicensed band, 20 to 160 MHz wide. The same air carries every phone, laptop and TV stream in the building.'
        ][gen],
        hdr: (g) => [['modulation', g.air], ['channel', g.bw], ['peak rate', g.rate]]
    },
    {
        title: 'Over the air to the tower',
        body: (g, gen) => [
            'FDMA: your call gets its own pair of frequencies and nobody else uses them until you hang up. The tower is a base station with one big antenna.',
            'TDMA: eight calls take turns in one 200 kHz channel, each in its own timeslot of 577 microseconds. The tower is a BTS.',
            'CDMA: everyone transmits on the whole 5 MHz at once and the tower picks calls apart by code. Both 3G families do it this way, WCDMA on the GSM side and CDMA2000 on the other.',
            'OFDMA: the tower hands out resource blocks, 12 subcarriers by 1 millisecond, to whoever needs them. The tower is an eNodeB.',
            'OFDMA plus massive MIMO: the tower steers narrow beams at individual phones, so the same frequencies get reused in different directions. The tower is a gNodeB.',
            'CSMA/CA: your router and every device in range take turns by listening before they talk. There is no licensed tower, just the router on the shelf.'
        ][gen],
        hdr: (g, gen) => [
            ['multiple access', g.access],
            ['tower is', ['base station', 'BTS', 'NodeB', 'eNodeB', 'gNodeB', 'your router'][gen]],
            ['others on the air', ['one call per frequency pair', '8 calls per channel', 'everyone, separated by code', 'many phones, shared blocks', 'many phones, separate beams', 'every device nearby'][gen]]
        ]
    },
    {
        title: 'Down the backhaul to the core',
        body: (g, gen) => [
            'The radio ends at the tower. In 1G the call was held open as a circuit all the way to the exchange, so there was nothing packet-shaped to send down a fibre.',
            'The tower puts your frames into packets and sends them down a fibre backhaul to the core. Voice still had its own circuit path; SMS did not need one.',
            'From 3G on everything, including voice, is packets over IP. The backhaul is fibre, microwave or both.',
            'From 3G on everything, including voice, is packets over IP. The backhaul is fibre, microwave or both.',
            'From 3G on everything, including voice, is packets over IP. Dense 5G sites lean on fibre because the radio link is no longer the slow part.',
            'Your router hands the packet to the ISP over the same kind of fibre the towers use. From here it is an ordinary wired internet path.'
        ][gen],
        hdr: (g, gen) => [
            ['backhaul', ['circuit to the exchange', 'fibre or microwave', 'fibre', 'fibre', 'fibre', 'ISP fibre'][gen]],
            ['radio here', 'none, it ended at the tower'],
            ['added delay', ['n/a', 'a few ms', '1-5 ms', '1-5 ms', 'under 1 ms', '1-5 ms'][gen]]
        ]
    },
    {
        title: 'The core routes you out',
        body: () => 'The core checks your SIM, gives your phone a public address through the packet gateway, and hands the packet to the internet. Every hop after this is a router choosing the next best link toward the server\'s network.',
        hdr: () => [['gateway', 'your public IP lives here'], ['next', 'internet backbone'], ['radio here', 'none']]
    },
    {
        title: 'The server answers',
        body: () => 'The server\'s network card receives the frame, the kernel reassembles your TCP stream, and the app writes the reply. The reply leaves as new packets, addressed back to the public IP the core gave you.',
        hdr: () => [['server sees', 'your public IP, not your phone'], ['reply', 'new packets, same path back'], ['radio here', 'none']]
    },
    {
        title: 'Back over the air',
        body: () => 'The reply crosses the internet, the core, the fibre and the last radio hop, and your phone shows the double tick. The air leg is only part of the round trip; the rest is routers, distance and the speed of light in glass.',
        hdr: (g, gen) => [
            ['round trip', g.lat],
            ['air leg', g.access],
            ['what you notice', ['nothing, no data', 'a wait on every tap', 'slow but usable', 'feels instant', 'feels instant', 'feels instant'][gen]]
        ]
    }
];
