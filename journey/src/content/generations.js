/**
 * One entry per generation chip. Everything shown about a generation comes from here:
 * the card header rows, the air diagram caption, the notes under the card, the tag that
 * rides with the packet while it is on the air, and the shape of the air itself
 * (`shape`, drawn by scene/air.js).
 */
export const GENS = [
    {
        k: '1G', name: '1G · AMPS', era: '1979-1984', air: 'FM analog', access: 'FDMA', bw: '30 kHz',
        rate: 'voice only', lat: 'not for data',
        shape: 'wave',
        tag: 'voice on the carrier',
        note: '1G carried voice, not data. A text message could not travel on it at all, so this shows the analog call the signal would have been.'
    },
    {
        k: '2G', name: '2G · GSM', era: '1991-1995', air: 'GMSK digital', access: 'TDMA', bw: '200 kHz',
        rate: '64 kbps peak', lat: '300-500 ms',
        shape: 'slots',
        tag: 'GMSK, 1 bit per symbol',
        note: 'SMS was born on 2G: 160 characters carried in one signalling message, no data connection needed.'
    },
    {
        k: '3G', name: '3G · UMTS', era: '2001-2005', air: 'QPSK / 16-QAM', access: 'CDMA (WCDMA)', bw: '5 MHz',
        rate: '2 Mbps peak', lat: '100-200 ms',
        shape: 'band',
        tag: 'QPSK, spread by your code',
        note: 'Two 3G families: WCDMA/UMTS from the GSM side, CDMA2000 from the other. Both spread every user across the whole 5 MHz with a code, so the air is a wide band, not a lane.'
    },
    {
        k: '4G', name: '4G · LTE', era: '2009-2012', air: 'OFDMA', access: 'OFDMA', bw: '20 MHz',
        rate: '100 Mbps peak', lat: '30-50 ms',
        shape: 'lanes',
        tag: 'QAM on 15 kHz subcarriers',
        note: 'LTE: the band is cut into parallel subcarriers and handed out as resource blocks every millisecond. The core is flat and all-IP, so even calls are packets.'
    },
    {
        k: '5G', name: '5G · NR', era: '2019-', air: 'CP-OFDM', access: 'OFDMA + beams', bw: '100 MHz (400 mmWave)',
        rate: '1 Gbps typical', lat: '10-20 ms',
        shape: 'beam',
        tag: 'QAM on a beam, short slots',
        note: 'Same OFDMA idea as 4G, with far wider channels, beams steered at you, and much shorter slots.'
    },
    {
        k: 'Wi-Fi', name: 'Wi-Fi · 802.11', era: '1997-', air: 'OFDM', access: 'CSMA/CA', bw: '20-160 MHz',
        rate: '100 Mbps typical', lat: '5-20 ms to the router',
        shape: 'shared',
        tag: 'OFDM in an 802.11 frame',
        note: 'No licensed tower: your own router in an unlicensed band, then the ISP fibre. You share the air with every device around you.'
    }
];

export const DEFAULT_GEN = 4;
