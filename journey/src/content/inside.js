// "Inside this stop": what actually happens at each leg of the journey, in plain
// words, with the numbers that make it concrete. Same shape as the wired-IP scene:
// a named part, one sentence of what it does, the value it produces.

import { GENS } from './generations.js';

const T = {
    sms: 'An SMS is capped at 140 bytes of payload (160 seven-bit characters) and rides one signalling message on the control channel, so no data connection is opened at all.',
    analog: 'On 1G there is no packet to send: the call is analog voice and a text had to wait for 2G. What the phone does here is open a voice circuit.',
    lteHdr: 'LTE adds PDCP, RLC and MAC headers, about 8 bytes in total, before the bytes reach the modem.',
    nrHdr: '5G adds PDCP 2, RLC 3 and MAC 2 bytes, so about 78 bytes are handed to the modem. For a short message, most of what crosses the air is headers.',
    wifiHdr: 'On Wi-Fi the 802.11 header is 24 to 30 bytes and the link layer adds 8 more, so about 109 bytes go on the air to carry 31.',
    wcdmaHdr: 'WCDMA adds RLC and MAC headers of about 6 bytes, then spreads the whole thing across the 5 MHz channel.'
};

export const INSIDE = [
    /* 0 -------------------------------------------------- message becomes bits */
    {
        sub: () => 'Inside the phone: what the message looks like before anything reaches the air.',
        blocks: (g, gen) => [
            {
                n: 'What you typed',
                t: '"hi this is how a packet travels" is 31 characters. In UTF-8 every one of them is a single byte, so the app has exactly 31 bytes to send.',
                v: '31 bytes'
            },
            {
                n: 'Socket headers',
                t: 'The app writes those 31 bytes into a TCP connection. TCP adds a 20-byte header, IP adds another 20, so 71 bytes leave the network stack. That TCP header is what lets the far end say "got it, send the next piece".',
                v: '71 bytes'
            },
            {
                n: 'The radio layer adds its own',
                t: [T.analog, T.sms, T.wcdmaHdr, T.lteHdr, T.nrHdr, T.wifiHdr][gen],
                v: ['no packet', '140 bytes max', 'about 77 bytes', 'about 79 bytes', 'about 78 bytes', 'about 109 bytes'][gen]
            },
            {
                n: 'The modem picks the format',
                t: 'The phone measures the signal it can hear (RSRP, and a channel-quality number the tower reads) and the tower answers with the modulation and the number of resource blocks to use. On 4G and 5G that choice is revisited every millisecond, so a phone at the cell edge falls back to QPSK while a phone beside the tower gets 256-QAM.',
                v: 're-chosen every 1 ms'
            },
            {
                n: 'Transmit power',
                t: 'A phone transmits at up to 23 dBm, about 200 mW. The tower sends power-control commands roughly a thousand times a second so that every phone in the cell arrives at the same strength, which is the only reason a distant phone is not drowned out by a nearby one.',
                v: '23 dBm, 200 mW'
            },
            {
                n: 'What is really happening',
                t: 'Nothing is "sent to the tower" in one go. The phone puts bytes in a queue, and the radio transmits whatever the schedule allows in the next slot.',
                v: 'queued, then scheduled'
            }
        ]
    },

    /* 1 ---------------------------------------------------- bits ride a wave */
    {
        sub: (g) => `Inside the radio: how 31 bytes become a waveform in a ${g.bw} channel.`,
        blocks: (g, gen) => [
            {
                n: 'Line coding',
                t: [
                    'FM: your voice wiggles the carrier frequency, about 5 kHz of deviation inside a 30 kHz channel. There are no symbols and no bits.',
                    'GMSK: one bit per symbol, and the symbol is a phase shift smoothed so the signal stays inside its 200 kHz channel.',
                    'QPSK: two bits per symbol, then each symbol is multiplied by a fast spreading code at 3.84 million chips a second.',
                    'OFDM with QAM: bits are mapped onto symbols (up to 6 bits each at 64-QAM) and each symbol rides one of hundreds of 15 kHz subcarriers.',
                    'CP-OFDM with up to 256-QAM: 8 bits per symbol on each subcarrier, with a cyclic prefix so reflections do not smear the symbols.',
                    'OFDM with up to 1024-QAM on Wi-Fi 6: the same idea as 4G, on subcarriers spaced 312.5 kHz apart in a band nobody licenses.'
                ][gen],
                v: g.air
            },
            {
                n: 'Symbols per second',
                t: [
                    'The carrier is a continuous wave, so the rate is just the channel width.',
                    '270,833 symbols a second in a 200 kHz channel, each one carrying exactly one bit.',
                    '3.84 million chips a second across 5 MHz; the data rate depends on how much spreading you can afford.',
                    'One symbol every 71 microseconds per subcarrier; 14 symbols make a 1 ms subframe.',
                    '30 kHz subcarrier spacing means a slot is 14 symbols in half a millisecond.',
                    'One symbol every 3.2 microseconds per subcarrier, plus a guard interval between them.'
                ][gen],
                v: ['analog', '270.8 kbit/s gross', '3.84 Mcps', '14 symbols / 1 ms', '14 symbols / 0.5 ms', '64 subcarriers']
            },
            {
                n: 'What the channel gives you',
                t: [
                    '30 kHz per call, and one call per channel until you hang up.',
                    'A 200 kHz carrier split eight ways: eight calls share the same frequency by taking turns.',
                    '5 MHz for everyone at once, separated by code rather than by frequency or time.',
                    '20 MHz split into 100 resource blocks of 180 kHz, handed out per millisecond.',
                    '100 MHz at 30 kHz spacing gives 273 resource blocks, and a slot is half as long as LTE\'s.',
                    '20 to 160 MHz of shared spectrum, where every neighbour\'s router competes for the same air.'
                ][gen],
                v: g.bw
            },
            {
                n: 'What the message costs on the air',
                t: [
                    'Nothing: this is a voice circuit, and the message itself cannot exist on 1G.',
                    '140 bytes at 9.6 kbit/s is about 0.12 s of airtime, plus the signalling to open the channel first.',
                    '78 bytes at a few hundred kbit/s is a fraction of a millisecond, but the phone waits its turn in the schedule.',
                    '78 bytes is 624 bits. One resource block is 12 subcarriers by 14 symbols, 168 resource elements, and at 64-QAM each carries 6 bits: one block holds 1008 bits, so the whole message fits in a single block inside one millisecond.',
                    'The same 624 bits at 256-QAM need about half a resource block, so the message is a rounding error in a 0.5 ms slot. The airtime that matters is the request, not the payload.',
                    '109 bytes at 65 Mbit/s is about 13 microseconds on the air. Waiting for a quiet moment on the channel costs far more than sending.'
                ][gen],
                v: ['n/a', '0.12 s', '< 1 ms', '1 block', '< 1 block', '13 us'],
                rows: gen === 3 ? ['1 RB  =  12 subcarriers x 15 kHz  =  180 kHz', '1 subframe  =  14 symbols  =  1 ms', '168 resource elements x 6 bits  =  1008 bits'] : null
            },
            {
                n: 'What the wave has to survive',
                t: 'Before it ever reaches a tower the signal loses energy with distance and is bounced off buildings, so the receiver sees several copies arriving at slightly different times. OFDM handles that with a guard interval, and the tower corrects what is left with channel coding.',
                v: 'multipath, fading'
            }
        ]
    },

    /* 2 ------------------------------------------------------ over the air */
    {
        sub: (g, gen) => `At the ${gen === 5 ? 'router' : 'tower'}: how your burst is picked out of everyone else's.`,
        blocks: (g, gen) => [
            {
                n: 'Sharing the channel',
                t: [
                    'FDMA: each call owns its own 30 kHz frequency pair, so there is nothing to share and nothing to schedule.',
                    'TDMA: eight calls take turns in one 200 kHz carrier, each in its own 577 microsecond timeslot of a 4.615 ms frame.',
                    'CDMA: everyone transmits on the whole 5 MHz at once and the tower separates them by code. Near and far phones arrive at very different strengths, which is why power control matters here more than anywhere.',
                    'OFDMA: the tower hands out resource blocks once per millisecond to whichever phone has data, so a busy phone can be given the whole channel and an idle one nothing.',
                    'OFDMA plus beams: the tower forms narrow beams at individual phones with an array of antenna elements, so the same frequencies are reused in different directions at the same moment.',
                    'CSMA/CA: there is no scheduler. Every device listens, waits a random backoff, and transmits only when the channel is quiet, then waits for an acknowledgement.'
                ][gen],
                v: g.access
            },
            {
                n: 'Keeping your burst apart',
                t: [
                    'Frequency alone. The tower is a base station with one big antenna on a hill.',
                    'Time: your phone transmits for 0.577 ms and stays silent for the rest of the frame.',
                    'A code: your signal is multiplied by a fast pseudo-random sequence, and the tower multiplies by the same one to pull it back out.',
                    'The block number: a resource block is 12 subcarriers for 1 ms, and the tower tells your phone exactly which ones to use.',
                    'A block plus a beam: the same block can serve two phones if their beams do not overlap.',
                    'Time plus a random backoff, and an ACK from the router after every frame. If two devices talk at once, both back off and try again.'
                ][gen],
                v: ['frequency', 'timeslot', 'code', 'resource block', 'block + beam', 'listen, then talk']
            },
            {
                n: 'Timing',
                t: [
                    'No timing: the call is a continuous analog stream.',
                    'Timing advance: the tower tells each phone to start earlier depending on distance, because radio travels 300 metres per microsecond. One bit of advance is about 1.1 km of round trip.',
                    'Chips must arrive aligned to a fraction of a chip, so the tower tracks each phone continuously and can hand a call between towers without a break.',
                    'The phone must arrive at the start of its slot within a few microseconds, so the tower issues a timing advance as the phone moves.',
                    'Slots are 0.5 ms and beams must be re-aimed as the phone moves, so 5G tracks the beam as well as the clock.',
                    'The router answers within a short interframe gap, and everyone else waits for that answer before counting down their backoff.'
                ][gen],
                v: ['n/a', '3.7 us per km', 'chip aligned', 'timing advance', '0.5 ms slots', 'DIFS + backoff']
            },
            {
                n: 'What the tower sends back',
                t: 'The tower checks the frame with a CRC. If it survived, your phone gets an acknowledgement within a few milliseconds; if not, it gets a NACK and the same bits are sent again. This happens so fast that you never see it, but on a weak signal a large share of what you send is a retransmission.',
                v: 'ACK or NACK'
            },
            {
                n: 'What the tower is',
                t: [
                    'A base station: a radio, an antenna and a link to the exchange.',
                    'A BTS, with a base station controller above it handling handovers.',
                    'A NodeB, with an RNC above it.',
                    'An eNodeB, which does its own scheduling and handovers.',
                    'A gNodeB, with a distributed radio unit and a central unit, and up to hundreds of antenna elements.',
                    'Your own router on a shelf, with no licence and no tower at all.'
                ][gen],
                v: ['base station', 'BTS', 'NodeB', 'eNodeB', 'gNodeB', 'your router'][gen]
            }
        ]
    },

    /* 3 ----------------------------------------------------------- backhaul */
    {
        sub: () => 'Between the tower and the core: where the radio ends and ordinary networking starts.',
        blocks: (g, gen) => [
            {
                n: 'What leaves the tower',
                t: [
                    'In 1G the circuit itself is held open all the way to the exchange, so there is nothing packet-shaped to hand over.',
                    'From 2G the tower wraps your frames in packets for the trip to the core, while voice still keeps its own circuit path.',
                    'From 3G everything, voice included, is IP packets. The tower becomes a router with a radio on the side.',
                    'The tower puts each packet into a GTP-U tunnel: your IP packet is wrapped inside another IP packet addressed to the gateway.',
                    'The same GTP-U tunnel, over a fatter link: a 5G site can put tens of gigabits into the backhaul.',
                    'Your router hands the packet to the ISP over the same kind of fibre the towers use.'
                ][gen],
                v: ['circuit', 'packets', 'all IP', 'GTP-U tunnel', 'GTP-U tunnel', 'ISP fibre'][gen]
            },
            {
                n: 'The link itself',
                t: 'Fibre, or microwave where fibre cannot reach. Light in glass travels about 200,000 km/s, so 500 km of fibre adds roughly 2.5 ms each way. A microwave hop adds 1 to 5 ms depending on distance and weather.',
                v: '~5 us per km'
            },
            {
                n: 'Why the radio is rarely the bottleneck',
                t: 'One tower site aggregates hundreds of phones onto a few gigabits of backhaul. On 4G and 5G the air interface is usually the slow part, which is exactly why the generations keep widening the channel rather than the fibre.',
                v: 'shared, not per phone'
            }
        ]
    },

    /* 4 --------------------------------------------------------------- core */
    {
        sub: () => 'Inside the core network: who you are, and how a private phone gets a public address.',
        blocks: (g, gen) => [
            {
                n: 'Who you are',
                t: 'Your SIM holds a secret key that never leaves the card. The network sends a random challenge, the SIM answers with a signed response, and the core checks it against the copy it holds. That is what makes the subscription yours, not the phone.',
                v: 'SIM authentication'
            },
            {
                n: 'The tunnel ends here',
                t: 'The tower\'s tunnel terminates at the packet gateway (the PGW on 4G, the UPF on 5G). The outer IP header is stripped off and what is left is your original packet, unchanged.',
                v: 'GTP-U terminated'
            },
            {
                n: 'Your public address',
                t: 'The gateway gives your phone a public IP and keeps a translation table, so every device in the cell can share the operator\'s addresses. The server you talk to never sees your phone\'s private address, only the one the gateway lent you.',
                v: 'NAT at the gateway'
            },
            {
                n: 'Out to the internet',
                t: 'From the gateway it is an ordinary internet path: routers choosing the next best link, each one looking up the destination in a table of roughly a million prefixes learned over BGP.',
                v: 'BGP, ~1M routes'
            }
        ]
    },

    /* 5 ------------------------------------------------------------- server */
    {
        sub: () => 'At the far end: what the server does with the packet when it arrives.',
        blocks: () => [
            {
                n: 'Receive',
                t: 'The network card checks the frame\'s checksum, the kernel matches the destination address and port 443 to a listening socket, and TCP puts the pieces back in order by sequence number.',
                v: 'frame accepted'
            },
            {
                n: 'Acknowledge',
                t: 'TCP sends an acknowledgement for the bytes it has. If an acknowledgement never comes, the sender retransmits; that is the whole reliability story of the internet, and it is why a lost radio frame does not lose your message.',
                v: 'ACK sent'
            },
            {
                n: 'Answer',
                t: 'The application writes a reply, and it leaves as brand new packets addressed to the public IP the core lent you. Nothing of the original packet survives except the addresses it is aimed at.',
                v: 'new packets, same path back'
            }
        ]
    },

    /* 6 ------------------------------------------------------ back over the air */
    {
        sub: (g) => `The reply: the same path backwards, in ${g.lat} round trip on ${g.k}.`,
        blocks: (g, gen) => [
            {
                n: 'Downlink scheduling',
                t: 'The tower schedules your phone\'s slot the same way it did on the way out, but now the queue is the server\'s reply. If the frame fails its checksum, it is retransmitted before the application ever notices.',
                v: 'scheduled again'
            },
            {
                n: 'Where the milliseconds go',
                t: 'Almost none of the round trip is the radio itself. The air leg is 1 to 2 ms; the rest is fibre distance, queueing at each router, and the server thinking.',
                v: g.lat,
                rows: ['air, phone to tower      1-2 ms', 'fibre, 500 km each way     2.5 ms', 'routers in between         1-3 ms', 'server processing          1-5 ms']
            },
            {
                n: 'What your phone shows',
                t: [
                    'Nothing: there is no data path to show anything on.',
                    'A wait on every tap, and one tick, because the network does not confirm delivery.',
                    'The double tick arrives, slowly.',
                    'The double tick arrives and it feels instant.',
                    'The double tick arrives and it feels instant.',
                    'The same, one hop shorter, because there is no tower in the path.'
                ][gen],
                v: ['n/a', 'slow', 'usable', 'instant', 'instant', 'instant'][gen]
            }
        ]
    }
];

/**
 * Resolve one step's panel for one generation. Blocks sometimes carry a value per
 * generation (an array) and sometimes a single string, so the resolution happens
 * here and the renderer only ever sees plain strings.
 */
export function insideFor(step, gen) {
    const entry = INSIDE[step];
    const generation = GENS[gen];
    if (!entry) throw new Error(`no depth panel for step ${step}`);

    return {
        sub: entry.sub(generation, gen),
        blocks: entry.blocks(generation, gen).map((block) => ({
            n: block.n,
            t: block.t,
            v: Array.isArray(block.v) ? block.v[gen] : block.v,
            rows: block.rows || null
        }))
    };
}
