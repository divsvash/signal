/** The one message this whole scene carries. */
export const MESSAGE = 'hi this is how a packet travels';

const encoder = new TextEncoder();

/** UTF-8 byte length, which is what the radio actually has to carry. */
export const byteLength = (text) => encoder.encode(text).length;

export const MESSAGE_BYTES = byteLength(MESSAGE);
