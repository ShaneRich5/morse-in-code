/**
 * What's in the converter, remembered while the page is open so that it can be
 * sent to another phone, and is still there on the way back. Never stored.
 */
let sentence = '';

export const getSentence = () => sentence;

export const keepSentence = (text: string) => {
  sentence = text;
};
